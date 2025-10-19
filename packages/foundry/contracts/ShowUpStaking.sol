//SPDX-License-Identifier: MIT
pragma solidity >=0.8.0 <0.9.0;

import "forge-std/console.sol";

/**
 * @title ShowUpStaking
 * @notice Lightweight coordinator for ShowUp social app
 * @dev Manages groups, rounds, and submission tracking
 *      All stake management and token custody is handled by StakingFinal (FHE contract)
 *      This contract only tracks timing, membership, and triggers slashing/rewards
 */
contract ShowUpStaking {
    // ========== CUSTOM ERRORS ==========

    error NotOwner();
    error NotGroupCreator();
    error InvalidGroupId();
    error GroupDoesNotExist();
    error NoActiveRound();
    error SubmissionWindowClosed();
    error MustBeGroupMember();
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

    // ========== STATE VARIABLES ==========

    address public immutable owner;
    address public automationContract; // Chainlink automation contract

    // StakingFinal FHE contract (handles all stake storage and token custody)
    address public stakingFinalAddress;

    // Timing parameters
    uint256 public submissionWindow = 2 minutes;       // Time window to post (T_window)

    // Group management
    struct Group {
        uint256 groupId;
        string name;
        address creator;
        address[] members;
        uint256 createdAt;
        uint256 memberCount;
    }

    uint256 public groupCounter;
    mapping(uint256 => Group) public groups;
    mapping(address => uint256[]) public userGroups;           // Groups a user belongs to
    mapping(uint256 => mapping(address => bool)) public isGroupMember;

    // Per-group rounds
    struct GroupRound {
        uint256 roundNumber;
        uint256 notificationTime;
        bool isActive;
        address[] notifiedMembers; // All group members who received notification
        address[] participants; // Who have sufficient stake to participate
        address[] submitters; // Who submitted on time
    }
    mapping(uint256 => uint256) public groupRoundCounter; // groupId => latest round number
    mapping(uint256 => GroupRound) public activeGroupRounds; // groupId => current active round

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
    event SubmissionWindowUpdated(uint256 submissionWindow);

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

    modifier groupRoundIsActive(uint256 groupId) {
        if (!activeGroupRounds[groupId].isActive) revert NoActiveRound();
        if (block.timestamp > activeGroupRounds[groupId].notificationTime + submissionWindow) {
            revert SubmissionWindowClosed();
        }
        _;
    }

    // ========== CONSTRUCTOR ==========

    constructor(address _owner, address _stakingFinal) {
        owner = _owner;
        stakingFinalAddress = _stakingFinal;
        console.log("ShowUpStaking deployed by:", _owner);
        console.log("Using StakingFinal at:", _stakingFinal);
    }

    // ========== STAKING NOTE ==========
    // All staking/unstaking is handled directly by StakingFinal contract
    // Users call StakingFinal.depositAndStake() and StakingFinal.withdrawStake()
    // This contract only tracks group membership and round timing

    // ========== GROUP MANAGEMENT FUNCTIONS ==========

    /**
     * @notice Create a new group
     * @param name The name of the group
     * @return groupId The ID of the newly created group
     */
    function createGroup(string memory name) external returns (uint256) {
        if (bytes(name).length == 0) revert GroupNameEmpty();
        if (bytes(name).length > 50) revert GroupNameTooLong();

        groupCounter++;
        uint256 newGroupId = groupCounter;

        Group storage newGroup = groups[newGroupId];
        newGroup.groupId = newGroupId;
        newGroup.name = name;
        newGroup.creator = msg.sender;
        newGroup.createdAt = block.timestamp;
        newGroup.memberCount = 1;

        // Creator automatically joins the group
        newGroup.members.push(msg.sender);
        isGroupMember[newGroupId][msg.sender] = true;
        userGroups[msg.sender].push(newGroupId);

        emit GroupCreated(newGroupId, name, msg.sender, block.timestamp);
        console.log("Group created:", newGroupId);
        console.log("Creator:", msg.sender);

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
    function submitPost(uint256 groupId, bytes32 contentHash) external groupRoundIsActive(groupId) {
        if (!isGroupMember[groupId][msg.sender]) revert MustBeGroupMember();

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
     * @dev Only the group creator can call. All members are included as participants.
     *      Stake requirements are enforced by StakingFinal when users try to decrypt/submit.
     */
    function triggerNotification(uint256 groupId) external onlyGroupCreatorOrAutomation(groupId) {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        if (activeGroupRounds[groupId].isActive) revert RoundAlreadyActive();

        groupRoundCounter[groupId]++;
        uint256 newRound = groupRoundCounter[groupId];

        // Create new round
        GroupRound storage round = activeGroupRounds[groupId];
        round.roundNumber = newRound;
        round.notificationTime = block.timestamp;
        round.isActive = true;

        // Clear previous arrays (if any)
        delete round.notifiedMembers;
        delete round.participants;
        delete round.submitters;

        // All group members are notified and can participate
        // Stake requirements will be checked by StakingFinal when they try to get encryption keys
        address[] memory members = groups[groupId].members;
        for (uint256 i = 0; i < members.length; i++) {
            address member = members[i];
            round.notifiedMembers.push(member);
            round.participants.push(member); // All members can attempt to participate
            emit UserNotifiedCanParticipate(groupId, newRound, member);
        }

        emit NotificationTriggered(groupId, newRound, block.timestamp, block.timestamp + submissionWindow);
        console.log("Round triggered for group:", groupId);
        console.log("Round number:", newRound);
        console.log("Total notified:", round.notifiedMembers.length);
        console.log("Participants:", round.participants.length);
    }

    /**
     * @notice Resolve the current round: trigger slashing/rewards via StakingFinal
     * @param groupId The group whose round to resolve
     * @param encryptedSlashPercentage Encrypted slash percentage from frontend
     * @param proof Cryptographic proof for the encrypted slash percentage
     * @dev Can only be called by group creator after submission window closes
     *      This function just builds the arrays and calls StakingFinal.processRound()
     */
    function resolveRound(
        uint256 groupId,
        bytes32 encryptedSlashPercentage,
        bytes calldata proof
    ) external onlyGroupCreator(groupId) {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        GroupRound storage round = activeGroupRounds[groupId];
        if (!round.isActive) revert NoActiveRound();
        if (block.timestamp <= round.notificationTime + submissionWindow) {
            revert SubmissionWindowStillOpen();
        }

        uint256 currentRound = round.roundNumber;
        uint256 participantCount = round.participants.length;

        // Build arrays for StakingFinal.processRound()
        address[] memory users = new address[](participantCount);
        bool[] memory submittedOnTime = new bool[](participantCount);

        for (uint256 i = 0; i < participantCount; i++) {
            address participant = round.participants[i];
            users[i] = participant;
            submittedOnTime[i] = groupRoundSubmissions[groupId][currentRound][participant].submitted;

            if (!submittedOnTime[i]) {
                emit UserSlashed(groupId, currentRound, participant, 0); // Amount unknown (encrypted)
                console.log("Marking user for slashing:", participant);
            }
        }

        // Call StakingFinal to process slashing and rewards with encrypted values
        // Note: This is a cross-contract call to Hardhat-deployed FHE contract
        (bool success, ) = stakingFinalAddress.call(
            abi.encodeWithSignature(
                "processRound(uint256,address[],bool[],bytes32,bytes)",
                groupId,
                users,
                submittedOnTime,
                encryptedSlashPercentage,
                proof
            )
        );
        require(success, "StakingFinal.processRound() failed");

        // Mark round as resolved
        round.isActive = false;

        emit RoundResolved(groupId, currentRound, 0, 0, round.submitters.length);
        console.log("Round resolved for group:", groupId);
        console.log("Participants processed:", participantCount);
        console.log("Punctual users:", round.submitters.length);
    }

    /**
     * @notice Update submission window timing
     * @param _submissionWindow New submission window in seconds
     */
    function updateSubmissionWindow(uint256 _submissionWindow) external onlyOwner {
        if (_submissionWindow < 1 minutes) revert WindowTooShort();
        submissionWindow = _submissionWindow;
        emit SubmissionWindowUpdated(_submissionWindow);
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
        uint256 deadline = activeGroupRounds[groupId].notificationTime + submissionWindow;
        if (block.timestamp >= deadline) return 0;
        return deadline - block.timestamp;
    }

    /**
     * @notice Get user's stake info for a specific group
     * @dev Stakes are managed by StakingFinal - query that contract directly
     */
    function getGroupStake(uint256 groupId, address user) external view returns (
        string memory message
    ) {
        return "Stakes managed by StakingFinal - query StakingFinal.getStake()";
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
        uint256 createdAt
    ) {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        if (groups[groupId].memberCount == 0) revert GroupDoesNotExist();
        Group memory group = groups[groupId];
        return (
            group.groupId,
            group.name,
            group.creator,
            group.memberCount,
            group.createdAt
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
     * @notice Check if a user needs to top up their stake for a group
     * @dev Stakes are managed by StakingFinal - query that contract
     */
    function needsStakeTopUp(uint256 groupId, address user) external pure returns (
        string memory message
    ) {
        return "Stakes managed by StakingFinal - query StakingFinal.getStake()";
    }

    /**
     * @notice Check if a user can participate in the current round for a group
     * @dev Stake requirements enforced by StakingFinal when getting encryption keys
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

        // Check if submission window has closed
        if (block.timestamp > round.notificationTime + submissionWindow) {
            return (false, "Submission window closed");
        }

        return (true, "Can participate - stake checked by StakingFinal");
    }

    /**
     * @notice Check if a user can view posts in the current round for a group
     * @dev Stake requirements enforced by StakingFinal when getting encryption keys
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

        return (true, "Can view posts - stake checked by StakingFinal");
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
     * @notice Set the automation contract address
     * @param _automationContract Address of the Chainlink automation contract
     * @dev Only owner can set this
     */
    function setAutomationContract(address _automationContract) external onlyOwner {
        automationContract = _automationContract;
    }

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
     * @notice Update StakingFinal contract address
     * @param _stakingFinal Address of new StakingFinal contract
     */
    function updateStakingFinal(address _stakingFinal) external onlyOwner {
        stakingFinalAddress = _stakingFinal;
        console.log("StakingFinal updated to:", _stakingFinal);
    }
}
