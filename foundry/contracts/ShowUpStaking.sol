//SPDX-License-Identifier: MIT
pragma solidity >=0.8.0 <0.9.0;

import "forge-std/console.sol";

/**
 * @title ShowUpStaking
 * @notice Staking and slashing contract for ShowUp social app with block-based daily notifications
 * @dev Users stake tokens, and those who don't post on time get slashed
 *
 * BLOCK-BASED TIMING SYSTEM:
 * - Uses block.number for all timing (Sepolia: ~12 sec/block)
 * - Daily notifications: Must wait 7200 blocks (~24 hours) between triggers
 * - Submission window: 10 blocks (~2 minutes) after notification to submit post
 * - No oracles needed - fully on-chain, deterministic timing
 *
 * DAILY NOTIFICATION FLOW:
 * 1. First trigger: Anytime (sets lastTriggerBlock)
 * 2. Next day: Can trigger anytime after 7200 blocks have passed
 * 3. After trigger: Users have 10 blocks to submit
 * 4. After submission window: Group creator resolves round
 */
contract ShowUpStaking {
    // ========== CUSTOM ERRORS ==========

    error NotOwner();
    error NotGroupCreator();
    error InvalidGroupId();
    error GroupDoesNotExist();
    error NoActiveStake();
    error InsufficientStake();
    error NoActiveRound();
    error SubmissionWindowClosed();
    error MustBeGroupMember();
    error MustSendETH();
    error CannotWithdrawDuringRound();
    error TransferFailed();
    error GroupNameEmpty();
    error GroupNameTooLong();
    error AlreadyMember();
    error NotMember();
    error RoundAlreadyActive();
    error SubmissionWindowStillOpen();
    error AlreadySubmitted();
    error InvalidContentHash();
    error SlashingTooHigh();
    error WindowTooShort();
    error NotAuthorized();
    error TooEarlyToTrigger();

    // ========== STATE VARIABLES ==========

    address public immutable owner;
    address public automationContract; // Chainlink automation contract

    // Block-based timing constants (Sepolia: ~12 sec/block)
    uint256 public constant BLOCKS_PER_DAY = 7200;           // ~1 day (7200 blocks * 12 sec ≈ 24 hours)
    uint256 public constant SUBMISSION_WINDOW_BLOCKS = 10;   // ~2 minutes for submissions

    // Staking parameters
    uint256 public stakeAmount = 0.01 ether;           // Fixed stake amount (s)
    uint256 public slashingFraction = 30;              // 30% slashing (f = 0.3)
    uint256 public submissionWindow = 2 minutes;       // Time window to post (T_window) - kept for backwards compatibility

    // Group management
    struct Group {
        uint256 groupId;
        string name;
        address creator;
        address[] members;
        uint256 createdAt;
        uint256 memberCount;
        uint256 requiredStake;  // Custom stake amount for this group
    }

    uint256 public groupCounter;
    mapping(uint256 => Group) public groups;
    mapping(address => uint256[]) public userGroups;           // Groups a user belongs to
    mapping(uint256 => mapping(address => bool)) public isGroupMember;

    // Per-group staking
    struct GroupStake {
        uint256 amount;
        bool isActive;
    }
    mapping(uint256 => mapping(address => GroupStake)) public groupStakes; // groupId => user => stake

    // Per-group rounds
    struct GroupRound {
        uint256 roundNumber;
        uint256 notificationTime;
        uint256 notificationBlock;      // Block when notification was triggered
        uint256 submissionDeadlineBlock; // Block when submission window closes
        bool isActive;
        address[] notifiedMembers; // All group members who received notification
        address[] participants; // Who have sufficient stake to participate
        address[] submitters; // Who submitted on time
    }
    mapping(uint256 => uint256) public groupRoundCounter; // groupId => latest round number
    mapping(uint256 => GroupRound) public activeGroupRounds; // groupId => current active round
    mapping(uint256 => uint256) public lastTriggerBlock; // groupId => last block when notification was triggered

    // Submission tracking per group per round
    struct Submission {
        bytes32 contentHash;
        uint256 timestamp;
        bool submitted;
    }
    mapping(uint256 => mapping(uint256 => mapping(address => Submission))) public groupRoundSubmissions;
    // groupId => roundNumber => user => submission

    // ========== EVENTS ==========

    // Group events
    event GroupCreated(uint256 indexed groupId, string name, address indexed creator, uint256 timestamp);
    event UserJoinedGroup(uint256 indexed groupId, address indexed user, uint256 timestamp);
    event UserLeftGroup(uint256 indexed groupId, address indexed user, uint256 timestamp);

    // Staking events
    event StakeDeposited(uint256 indexed groupId, address indexed user, uint256 amount);
    event NotificationTriggered(uint256 indexed groupId, uint256 indexed roundNumber, uint256 timestamp, uint256 deadline);
    event UserNotifiedCanParticipate(uint256 indexed groupId, uint256 indexed roundNumber, address indexed user);
    event UserNotifiedInsufficientStake(uint256 indexed groupId, uint256 indexed roundNumber, address indexed user, uint256 currentStake, uint256 deficit);
    event PostSubmitted(uint256 indexed groupId, uint256 indexed roundNumber, address indexed user, bytes32 contentHash, uint256 timestamp);
    event RoundResolved(uint256 indexed groupId, uint256 indexed roundNumber, uint256 slashedAmount, uint256 rewardPerUser, uint256 punctualUsers);
    event UserSlashed(uint256 indexed groupId, uint256 indexed roundNumber, address indexed user, uint256 amount);
    event RewardClaimed(uint256 indexed groupId, uint256 indexed roundNumber, address indexed user, uint256 amount);
    event StakeWithdrawn(uint256 indexed groupId, address indexed user, uint256 amount);
    event ParametersUpdated(uint256 stakeAmount, uint256 slashingFraction, uint256 submissionWindow);

    // ========== MODIFIERS ==========

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyGroupCreator(uint256 groupId) {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        if (groups[groupId].memberCount == 0) revert GroupDoesNotExist();
        if (msg.sender != groups[groupId].creator) revert NotGroupCreator();
        _;
    }

    modifier onlyGroupCreatorOrAutomation(uint256 groupId) {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        if (groups[groupId].memberCount == 0) revert GroupDoesNotExist();
        if (msg.sender != groups[groupId].creator && msg.sender != automationContract) {
            revert NotAuthorized();
        }
        _;
    }

    modifier hasGroupStake(uint256 groupId) {
        if (!groupStakes[groupId][msg.sender].isActive) revert NoActiveStake();
        if (groupStakes[groupId][msg.sender].amount < groups[groupId].requiredStake) revert InsufficientStake();
        _;
    }

    modifier groupRoundIsActive(uint256 groupId) {
        if (!activeGroupRounds[groupId].isActive) revert NoActiveRound();
        // Check if submission window has closed (using block numbers)
        if (block.number > activeGroupRounds[groupId].submissionDeadlineBlock) {
            revert SubmissionWindowClosed();
        }
        _;
    }

    // ========== CONSTRUCTOR ==========

    constructor(address _owner) {
        owner = _owner;
        console.log("ShowUpStaking deployed by:", _owner);
    }

    // ========== STAKING FUNCTIONS ==========

    /**
     * @notice Stake or top up stake for a specific group to participate in ShowUp rounds
     * @param groupId The group to stake for
     * @dev Users can stake initially or top up if their balance is low. Stake persists across rounds.
     */
    function stakeForGroup(uint256 groupId) external payable {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        if (!isGroupMember[groupId][msg.sender]) revert MustBeGroupMember();
        if (msg.value == 0) revert MustSendETH();

        GroupStake storage userStake = groupStakes[groupId][msg.sender];

        // Add to existing stake or create new one
        userStake.amount += msg.value;
        userStake.isActive = true;

        emit StakeDeposited(groupId, msg.sender, msg.value);
        console.log("User staked for group:", groupId);
        console.log("User:", msg.sender);
        console.log("Amount:", msg.value);
        console.log("New total stake:", userStake.amount);
    }

    /**
     * @notice Withdraw stake from a group (only when no active round)
     * @param groupId The group to withdraw stake from
     */
    function withdrawGroupStake(uint256 groupId) external hasGroupStake(groupId) {
        if (activeGroupRounds[groupId].isActive) revert CannotWithdrawDuringRound();

        uint256 amount = groupStakes[groupId][msg.sender].amount;
        groupStakes[groupId][msg.sender].isActive = false;
        groupStakes[groupId][msg.sender].amount = 0;

        (bool success, ) = msg.sender.call{value: amount}("");
        if (!success) revert TransferFailed();

        emit StakeWithdrawn(groupId, msg.sender, amount);
    }

    // ========== GROUP MANAGEMENT FUNCTIONS ==========

    /**
     * @notice Create a new group
     * @param name The name of the group
     * @param requiredStake The amount each member must stake (in wei)
     * @return groupId The ID of the newly created group
     */
    function createGroup(string memory name, uint256 requiredStake) external returns (uint256) {
        if (bytes(name).length == 0) revert GroupNameEmpty();
        if (bytes(name).length > 50) revert GroupNameTooLong();
        if (requiredStake == 0) revert MustSendETH();

        groupCounter++;
        uint256 newGroupId = groupCounter;

        Group storage newGroup = groups[newGroupId];
        newGroup.groupId = newGroupId;
        newGroup.name = name;
        newGroup.creator = msg.sender;
        newGroup.createdAt = block.timestamp;
        newGroup.memberCount = 1;
        newGroup.requiredStake = requiredStake;

        // Creator automatically joins the group
        newGroup.members.push(msg.sender);
        isGroupMember[newGroupId][msg.sender] = true;
        userGroups[msg.sender].push(newGroupId);

        emit GroupCreated(newGroupId, name, msg.sender, block.timestamp);
        console.log("Group created:", newGroupId);
        console.log("Creator:", msg.sender);
        console.log("Required stake:", requiredStake);

        return newGroupId;
    }

    /**
     * @notice Join an existing group
     * @param groupId The ID of the group to join
     */
    function joinGroup(uint256 groupId) external {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        if (groups[groupId].memberCount == 0) revert GroupDoesNotExist();
        if (isGroupMember[groupId][msg.sender]) revert AlreadyMember();

        Group storage group = groups[groupId];
        group.members.push(msg.sender);
        group.memberCount++;
        isGroupMember[groupId][msg.sender] = true;
        userGroups[msg.sender].push(groupId);

        emit UserJoinedGroup(groupId, msg.sender, block.timestamp);
        console.log("User joined group:", groupId);
        console.log("User address:", msg.sender);
    }

    /**
     * @notice Leave a group
     * @param groupId The ID of the group to leave
     */
    function leaveGroup(uint256 groupId) external {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        if (!isGroupMember[groupId][msg.sender]) revert NotMember();

        Group storage group = groups[groupId];

        // Remove from isGroupMember mapping
        isGroupMember[groupId][msg.sender] = false;
        group.memberCount--;

        // Remove from members array
        for (uint256 i = 0; i < group.members.length; i++) {
            if (group.members[i] == msg.sender) {
                group.members[i] = group.members[group.members.length - 1];
                group.members.pop();
                break;
            }
        }

        // Remove from userGroups array
        uint256[] storage myGroups = userGroups[msg.sender];
        for (uint256 i = 0; i < myGroups.length; i++) {
            if (myGroups[i] == groupId) {
                myGroups[i] = myGroups[myGroups.length - 1];
                myGroups.pop();
                break;
            }
        }

        emit UserLeftGroup(groupId, msg.sender, block.timestamp);
        console.log("User left group:", groupId);
        console.log("User address:", msg.sender);

        // If group is now empty, clear it completely
        if (group.memberCount == 0) {
            delete groups[groupId];
            console.log("Group deleted:", groupId);
        }
    }

    /**
     * @notice Submit your ShowUp post for a group's round
     * @param groupId The group for which you're submitting
     * @param contentHash Hash of the post content (image + metadata)
     * @dev Can only be called within the submission window
     */
    function submitPost(uint256 groupId, bytes32 contentHash) external hasGroupStake(groupId) groupRoundIsActive(groupId) {
        uint256 currentRound = activeGroupRounds[groupId].roundNumber;
        if (groupRoundSubmissions[groupId][currentRound][msg.sender].submitted) revert AlreadySubmitted();
        if (contentHash == bytes32(0)) revert InvalidContentHash();

        groupRoundSubmissions[groupId][currentRound][msg.sender] = Submission({
            contentHash: contentHash,
            timestamp: block.timestamp,
            submitted: true
        });

        activeGroupRounds[groupId].submitters.push(msg.sender);

        emit PostSubmitted(groupId, currentRound, msg.sender, contentHash, block.timestamp);
        console.log("Post submitted for group:", groupId);
        console.log("Round:", currentRound);
        console.log("User:", msg.sender);
    }

    // ========== ADMIN FUNCTIONS ==========

    /**
     * @notice Trigger a new ShowUp notification round for a specific group
     * @param groupId The group to start a round for
     * @dev Block-based daily notification system:
     *      - Must wait BLOCKS_PER_DAY (7200 blocks ≈ 24h) since last trigger
     *      - Must trigger within NOTIFICATION_WINDOW_BLOCKS (10 blocks ≈ 2min) window
     *      - Once per day enforcement via block numbers
     */
    function triggerNotification(uint256 groupId) external onlyGroupCreatorOrAutomation(groupId) {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        if (activeGroupRounds[groupId].isActive) revert RoundAlreadyActive();

        // NEW: Check that ALL members have staked before starting round
        address[] memory members = groups[groupId].members;
        uint256 requiredStake = groups[groupId].requiredStake;
        for (uint256 i = 0; i < members.length; i++) {
            GroupStake memory stake = groupStakes[groupId][members[i]];
            if (!stake.isActive || stake.amount < requiredStake) {
                revert InsufficientStake();
            }
        }

        uint256 lastTrigger = lastTriggerBlock[groupId];

        // First trigger ever for this group - allow anytime
        if (lastTrigger == 0) {
            // Allow first trigger anytime
        } else {
            // Subsequent triggers must wait for daily cooldown
            uint256 nextAllowedBlock = lastTrigger + BLOCKS_PER_DAY;

            // Check if 24 hours (7200 blocks) have passed
            if (block.number < nextAllowedBlock) {
                revert TooEarlyToTrigger();
            }
            // No upper limit - can trigger anytime after cooldown
        }

        // Update last trigger block
        lastTriggerBlock[groupId] = block.number;

        groupRoundCounter[groupId]++;
        uint256 newRound = groupRoundCounter[groupId];

        // Create new round
        GroupRound storage round = activeGroupRounds[groupId];
        round.roundNumber = newRound;
        round.notificationTime = block.timestamp;
        round.notificationBlock = block.number;
        round.submissionDeadlineBlock = block.number + SUBMISSION_WINDOW_BLOCKS;
        round.isActive = true;

        // Clear previous arrays (if any)
        delete round.notifiedMembers;
        delete round.participants;
        delete round.submitters;

        // Process all group members (reusing members and requiredStake from above)
        for (uint256 i = 0; i < members.length; i++) {
            address member = members[i];
            GroupStake memory stake = groupStakes[groupId][member];

            // All members get notified
            round.notifiedMembers.push(member);

            // Check if member has sufficient stake to participate
            if (stake.isActive && stake.amount >= requiredStake) {
                // User can participate - add to participants
                round.participants.push(member);
                emit UserNotifiedCanParticipate(groupId, newRound, member);
            } else {
                // User cannot participate - needs to top up
                uint256 currentStake = stake.amount;
                uint256 deficit = currentStake < requiredStake ? requiredStake - currentStake : requiredStake;
                emit UserNotifiedInsufficientStake(groupId, newRound, member, currentStake, deficit);
            }
        }

        emit NotificationTriggered(groupId, newRound, block.timestamp, block.timestamp + submissionWindow);
        console.log("Round triggered for group:", groupId);
        console.log("Round number:", newRound);
        console.log("Total notified:", round.notifiedMembers.length);
        console.log("Can participate:", round.participants.length);
    }

    /**
     * @notice Resolve the current round: slash late users and distribute rewards
     * @param groupId The group whose round to resolve
     * @dev Can only be called by group creator after submission window closes
     */
    function resolveRound(uint256 groupId) external onlyGroupCreator(groupId) {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        GroupRound storage round = activeGroupRounds[groupId];
        if (!round.isActive) revert NoActiveRound();
        // Check if submission window has closed (using block numbers)
        if (block.number <= round.submissionDeadlineBlock) {
            revert SubmissionWindowStillOpen();
        }

        uint256 currentRound = round.roundNumber;
        uint256 totalSlashed = 0;
        uint256 punctualCount = round.submitters.length;

        // Iterate through all participants and slash those who didn't submit
        for (uint256 i = 0; i < round.participants.length; i++) {
            address participant = round.participants[i];

            // Check if participant submitted on time
            if (!groupRoundSubmissions[groupId][currentRound][participant].submitted) {
                // User didn't submit - SLASH them
                GroupStake storage userStake = groupStakes[groupId][participant];
                uint256 slashAmount = (userStake.amount * slashingFraction) / 100;
                userStake.amount -= slashAmount;
                totalSlashed += slashAmount;

                // If stake falls below minimum threshold (1% of required stake), auto-deactivate
                if (userStake.amount < (groups[groupId].requiredStake / 100)) {
                    userStake.isActive = false;
                    console.log("Stake auto-deactivated (too low):", participant);
                }

                emit UserSlashed(groupId, currentRound, participant, slashAmount);
                console.log("Slashed user:", participant);
                console.log("Amount:", slashAmount);
            }
        }

        // Distribute rewards to punctual users
        if (punctualCount > 0 && totalSlashed > 0) {
            uint256 rewardPerUser = totalSlashed / punctualCount;

            for (uint256 i = 0; i < round.submitters.length; i++) {
                address user = round.submitters[i];
                groupStakes[groupId][user].amount += rewardPerUser;
                emit RewardClaimed(groupId, currentRound, user, rewardPerUser);
            }

            console.log("Reward per user:", rewardPerUser);
        }

        // Mark round as resolved
        round.isActive = false;

        emit RoundResolved(groupId, currentRound, totalSlashed, punctualCount > 0 ? totalSlashed / punctualCount : 0, punctualCount);
        console.log("Round resolved for group:", groupId);
        console.log("Total slashed:", totalSlashed);
        console.log("Punctual users:", punctualCount);
    }

    /**
     * @notice Update staking parameters
     * @param _stakeAmount New stake amount
     * @param _slashingFraction New slashing fraction (percentage)
     * @param _submissionWindow New submission window in seconds
     */
    function updateParameters(
        uint256 _stakeAmount,
        uint256 _slashingFraction,
        uint256 _submissionWindow
    ) external onlyOwner {
        if (_slashingFraction > 100) revert SlashingTooHigh();
        if (_submissionWindow < 1 minutes) revert WindowTooShort();

        stakeAmount = _stakeAmount;
        slashingFraction = _slashingFraction;
        submissionWindow = _submissionWindow;

        emit ParametersUpdated(_stakeAmount, _slashingFraction, _submissionWindow);
    }

    /**
     * @notice Emergency function to cancel current round for a group
     * @param groupId The group whose round to cancel
     * @dev Only group creator can cancel. Use in case of critical issues.
     */
    function cancelRound(uint256 groupId) external onlyGroupCreator(groupId) {
        if (!activeGroupRounds[groupId].isActive) revert NoActiveRound();
        activeGroupRounds[groupId].isActive = false;
        console.log("Round cancelled for group:", groupId);
    }

    // ========== VIEW FUNCTIONS ==========

    /**
     * @notice Check if user submitted in current round for a group
     * @param groupId The group to check
     * @param user The user to check
     */
    function hasSubmitted(uint256 groupId, address user) external view returns (bool) {
        uint256 currentRound = activeGroupRounds[groupId].roundNumber;
        return groupRoundSubmissions[groupId][currentRound][user].submitted;
    }

    /**
     * @notice Get submission details for a user in a specific group round
     * @param groupId The group
     * @param roundNumber The round number
     * @param user The user
     */
    function getSubmission(uint256 groupId, uint256 roundNumber, address user) external view returns (
        bytes32 contentHash,
        uint256 timestamp,
        bool submitted
    ) {
        Submission memory sub = groupRoundSubmissions[groupId][roundNumber][user];
        return (sub.contentHash, sub.timestamp, sub.submitted);
    }

    /**
     * @notice Get number of submissions in current round for a group
     * @param groupId The group to check
     */
    function getSubmissionCount(uint256 groupId) external view returns (uint256) {
        return activeGroupRounds[groupId].submitters.length;
    }

    /**
     * @notice Get time remaining in current submission window for a group
     * @param groupId The group to check
     */
    function getTimeRemaining(uint256 groupId) external view returns (uint256) {
        if (!activeGroupRounds[groupId].isActive) return 0;
        uint256 deadlineBlock = activeGroupRounds[groupId].submissionDeadlineBlock;
        if (block.number >= deadlineBlock) return 0;
        // Return blocks remaining (can be converted to time: blocks * 12 seconds)
        return deadlineBlock - block.number;
    }

    /**
     * @notice Get blocks remaining until submission deadline
     * @param groupId The group ID
     * @return blocksRemaining Number of blocks left to submit (0 if round inactive or expired)
     */
    function getBlocksRemaining(uint256 groupId) external view returns (uint256 blocksRemaining) {
        if (!activeGroupRounds[groupId].isActive) return 0;
        uint256 deadlineBlock = activeGroupRounds[groupId].submissionDeadlineBlock;
        if (block.number >= deadlineBlock) return 0;
        return deadlineBlock - block.number;
    }

    /**
     * @notice Check if a group can trigger notification now
     * @param groupId The group ID
     * @return canTrigger True if notification can be triggered
     * @return blocksUntilNext Blocks until next trigger window opens (0 if can trigger now)
     */
    function canTriggerNotification(uint256 groupId) external view returns (
        bool canTrigger,
        uint256 blocksUntilNext
    ) {
        if (activeGroupRounds[groupId].isActive) {
            // Cannot trigger if round is active
            return (false, 0);
        }

        uint256 lastTrigger = lastTriggerBlock[groupId];

        // First trigger ever - can trigger anytime
        if (lastTrigger == 0) {
            return (true, 0);
        }

        uint256 nextAllowedBlock = lastTrigger + BLOCKS_PER_DAY;

        // Too early - return blocks to wait
        if (block.number < nextAllowedBlock) {
            return (false, nextAllowedBlock - block.number);
        }

        // Cooldown passed - can trigger anytime now
        return (true, 0);
    }

    /**
     * @notice Get user's stake info for a specific group
     * @param groupId The group
     * @param user The user
     */
    function getGroupStake(uint256 groupId, address user) external view returns (
        uint256 amount,
        bool isActive
    ) {
        GroupStake memory stake = groupStakes[groupId][user];
        return (stake.amount, stake.isActive);
    }

    /**
     * @notice Get current round info for a group
     * @param groupId The group
     */
    function getGroupRoundInfo(uint256 groupId) external view returns (
        uint256 roundNumber,
        uint256 notificationTime,
        bool isActive,
        uint256 notifiedCount,
        uint256 participantCount,
        uint256 submitterCount
    ) {
        GroupRound memory round = activeGroupRounds[groupId];
        return (
            round.roundNumber,
            round.notificationTime,
            round.isActive,
            round.notifiedMembers.length,
            round.participants.length,
            round.submitters.length
        );
    }

    /**
     * @notice Get group information
     * @param groupId The ID of the group
     */
    function getGroup(uint256 groupId) external view returns (
        uint256 id,
        string memory name,
        address creator,
        uint256 memberCount,
        uint256 createdAt,
        uint256 requiredStake
    ) {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        if (groups[groupId].memberCount == 0) revert GroupDoesNotExist();
        Group memory group = groups[groupId];
        return (
            group.groupId,
            group.name,
            group.creator,
            group.memberCount,
            group.createdAt,
            group.requiredStake
        );
    }

    /**
     * @notice Get all members of a group
     * @param groupId The ID of the group
     */
    function getGroupMembers(uint256 groupId) external view returns (address[] memory) {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        return groups[groupId].members;
    }

    /**
     * @notice Get all groups a user belongs to
     * @param user The address of the user
     */
    function getUserGroups(address user) external view returns (uint256[] memory) {
        return userGroups[user];
    }

    /**
     * @notice Check if a user is a member of a group
     * @param groupId The ID of the group
     * @param user The address of the user
     */
    function isMemberOfGroup(uint256 groupId, address user) external view returns (bool) {
        return isGroupMember[groupId][user];
    }

    /**
     * @notice Get total number of groups created
     */
    function getTotalGroups() external view returns (uint256) {
        return groupCounter;
    }

    /**
     * @notice Check if all members of a group have staked the required amount
     * @param groupId The group to check
     * @return allStaked True if all members have staked
     * @return stakedCount Number of members who have staked
     * @return totalMembers Total number of members in the group
     */
    function areAllMembersStaked(uint256 groupId) external view returns (
        bool allStaked,
        uint256 stakedCount,
        uint256 totalMembers
    ) {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();

        address[] memory members = groups[groupId].members;
        uint256 requiredStake = groups[groupId].requiredStake;
        totalMembers = members.length;
        stakedCount = 0;

        for (uint256 i = 0; i < members.length; i++) {
            GroupStake memory stake = groupStakes[groupId][members[i]];
            if (stake.isActive && stake.amount >= requiredStake) {
                stakedCount++;
            }
        }

        allStaked = (stakedCount == totalMembers);
        return (allStaked, stakedCount, totalMembers);
    }

    /**
     * @notice Check if a user needs to top up their stake for a group
     * @param groupId The group to check
     * @param user The user to check
     * @return needsTopUp True if user's stake is below required amount
     * @return currentStake User's current stake amount
     * @return deficit Amount needed to reach minimum stake
     */
    function needsStakeTopUp(uint256 groupId, address user) external view returns (
        bool needsTopUp,
        uint256 currentStake,
        uint256 deficit
    ) {
        GroupStake memory stake = groupStakes[groupId][user];
        uint256 requiredStake = groups[groupId].requiredStake;
        currentStake = stake.amount;

        if (!stake.isActive || currentStake < requiredStake) {
            needsTopUp = true;
            deficit = currentStake < requiredStake ? requiredStake - currentStake : requiredStake;
        } else {
            needsTopUp = false;
            deficit = 0;
        }

        return (needsTopUp, currentStake, deficit);
    }

    /**
     * @notice Check if a user can participate in the current round for a group
     * @param groupId The group to check
     * @param user The user to check
     * @return canParticipate True if user can submit/view posts
     * @return reason Explanation of why or why not
     */
    function canParticipateInRound(uint256 groupId, address user) external view returns (
        bool canParticipate,
        string memory reason
    ) {
        // Check if user is a group member
        if (!isGroupMember[groupId][user]) {
            return (false, "Not a member of this group");
        }

        // Check if there's an active round
        GroupRound memory round = activeGroupRounds[groupId];
        if (!round.isActive) {
            return (false, "No active round");
        }

        // Check if submission window has closed (using block numbers)
        if (block.number > round.submissionDeadlineBlock) {
            return (false, "Submission window closed");
        }

        // Check if user has sufficient stake
        GroupStake memory stake = groupStakes[groupId][user];
        uint256 requiredStake = groups[groupId].requiredStake;
        if (!stake.isActive || stake.amount < requiredStake) {
            uint256 deficit = stake.amount < requiredStake ? requiredStake - stake.amount : requiredStake;
            return (false, string(abi.encodePacked("Insufficient stake. Need to top up ", _uintToString(deficit), " wei")));
        }

        return (true, "Can participate");
    }

    /**
     * @notice Check if a user can view posts in the current round for a group
     * @param groupId The group to check
     * @param user The user to check
     * @return canView True if user can view posts
     * @return reason Explanation of why or why not
     */
    function canViewRoundPosts(uint256 groupId, address user) external view returns (
        bool canView,
        string memory reason
    ) {
        // Check if user is a group member
        if (!isGroupMember[groupId][user]) {
            return (false, "Not a member of this group");
        }

        // Check if there's an active round
        GroupRound memory round = activeGroupRounds[groupId];
        if (!round.isActive) {
            return (false, "No active round");
        }

        // Check if user has sufficient stake to be a participant
        GroupStake memory stake = groupStakes[groupId][user];
        uint256 requiredStake = groups[groupId].requiredStake;
        if (!stake.isActive || stake.amount < requiredStake) {
            uint256 deficit = stake.amount < requiredStake ? requiredStake - stake.amount : requiredStake;
            return (false, string(abi.encodePacked("Cannot view posts. Need to stake ", _uintToString(deficit), " wei to participate")));
        }

        return (true, "Can view posts");
    }

    /**
     * @notice Get user's participation status for current round
     * @param groupId The group to check
     * @param user The user to check
     * @return isNotified User received notification
     * @return isParticipant User has sufficient stake to participate
     * @return userHasSubmitted User has submitted their post
     */
    function getUserRoundStatus(uint256 groupId, address user) external view returns (
        bool isNotified,
        bool isParticipant,
        bool userHasSubmitted
    ) {
        GroupRound memory round = activeGroupRounds[groupId];
        if (!round.isActive) {
            return (false, false, false);
        }

        uint256 currentRound = round.roundNumber;

        // Check if user is in notified members
        for (uint256 i = 0; i < round.notifiedMembers.length; i++) {
            if (round.notifiedMembers[i] == user) {
                isNotified = true;
                break;
            }
        }

        // Check if user is in participants
        for (uint256 i = 0; i < round.participants.length; i++) {
            if (round.participants[i] == user) {
                isParticipant = true;
                break;
            }
        }

        // Check if user has submitted
        userHasSubmitted = groupRoundSubmissions[groupId][currentRound][user].submitted;

        return (isNotified, isParticipant, userHasSubmitted);
    }

    // Helper function to convert uint to string
    function _uintToString(uint256 value) internal pure returns (string memory) {
        if (value == 0) {
            return "0";
        }
        uint256 temp = value;
        uint256 digits;
        while (temp != 0) {
            digits++;
            temp /= 10;
        }
        bytes memory buffer = new bytes(digits);
        while (value != 0) {
            digits -= 1;
            buffer[digits] = bytes1(uint8(48 + uint256(value % 10)));
            value /= 10;
        }
        return string(buffer);
    }

    // ========== AUTOMATION INTERFACE ==========


    /**
     * @notice Get the creator of a group
     * @param groupId The group ID
     * @return Address of the group creator
     */
    function getGroupCreator(uint256 groupId) external view returns (address) {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        return groups[groupId].creator;
    }

    /**
     * @notice Check if a group exists
     * @param groupId The group ID to check
     * @return True if group exists and has members
     */
    function groupExists(uint256 groupId) external view returns (bool) {
        if (groupId == 0 || groupId > groupCounter) return false;
        return groups[groupId].memberCount > 0;
    }

    /**
     * @notice Check if an address is a member of a group
     * @param groupId The group ID
     * @param user The user address to check
     * @return True if user is a member, false otherwise
     */
    function isMember(uint256 groupId, address user) external view returns (bool) {
        return isGroupMember[groupId][user];
    }

    // ========== NUCLEAR RESET (TESTING ONLY) ==========

    /**
     * @notice ☢️ NUCLEAR RESET - Resets all contract state
     * @dev WARNING: This function can be called by ANYONE and will:
     *      - Reset all group counters to 0
     *      - Clear all group data
     *      - Reset all stakes
     *      - Clear all active rounds
     *      - Reset lastTriggerBlock for all groups
     * @dev This is intended for TESTING ONLY - remove before mainnet deployment!
     */
    function nuclearReset() external {
        // Reset main counters
        uint256 totalGroups = groupCounter;
        groupCounter = 0;
        //currentRound = 0;

        // Clear all groups and related data
        for (uint256 i = 1; i <= totalGroups; i++) {
            Group storage group = groups[i];

            // Clear all member stakes and memberships
            for (uint256 j = 0; j < group.members.length; j++) {
                address member = group.members[j];
                delete groupStakes[i][member];
                delete isGroupMember[i][member];
            }

            // Clear user groups mapping
            for (uint256 j = 0; j < group.members.length; j++) {
                delete userGroups[group.members[j]];
            }

            // Clear round data
            delete activeGroupRounds[i];
            delete lastTriggerBlock[i];

            // Clear the group itself
            delete groups[i];
        }

        emit NuclearResetExecuted(msg.sender, block.timestamp);
    }

    // Event for nuclear reset
    event NuclearResetExecuted(address indexed executor, uint256 timestamp);
}
