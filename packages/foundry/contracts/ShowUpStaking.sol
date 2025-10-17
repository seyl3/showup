//SPDX-License-Identifier: MIT
pragma solidity >=0.8.0 <0.9.0;

import "forge-std/console.sol";

/**
 * @title ShowUpStaking
 * @notice Staking and slashing contract for ShowUp social app
 * @dev Users stake tokens, and those who don't post on time get slashed
 */
contract ShowUpStaking {
    // ========== STATE VARIABLES ==========

    address public immutable owner;

    // Staking parameters
    uint256 public stakeAmount = 0.01 ether;           // Fixed stake amount (s)
    uint256 public slashingFraction = 30;              // 30% slashing (f = 0.3)
    uint256 public submissionWindow = 2 minutes;       // Time window to post (T_window)

    // Group management
    struct Group {
        uint256 groupId;
        string name;
        address creator;
        address[] members;
        uint256 createdAt;
        bool isActive;
        uint256 memberCount;
    }

    uint256 public groupCounter;
    mapping(uint256 => Group) public groups;
    mapping(address => uint256[]) public userGroups;           // Groups a user belongs to
    mapping(uint256 => mapping(address => bool)) public isGroupMember;

    // Round state
    uint256 public currentRound = 0;
    uint256 public notificationTime;
    bool public roundActive = false;

    // User data
    struct UserStake {
        uint256 amount;
        uint256 joinedRound;
        bool isActive;
    }

    mapping(address => UserStake) public userStakes;

    // Submission tracking per round
    struct Submission {
        bytes32 contentHash;
        uint256 timestamp;
        bool submitted;
    }

    mapping(uint256 => mapping(address => Submission)) public submissions;
    mapping(uint256 => address[]) public roundParticipants;
    mapping(uint256 => address[]) public roundSubmitters;

    // Pool for slashed funds
    uint256 public rewardPool;

    // ========== EVENTS ==========

    // Group events
    event GroupCreated(uint256 indexed groupId, string name, address indexed creator, uint256 timestamp);
    event UserJoinedGroup(uint256 indexed groupId, address indexed user, uint256 timestamp);
    event UserLeftGroup(uint256 indexed groupId, address indexed user, uint256 timestamp);
    event GroupDeactivated(uint256 indexed groupId, uint256 timestamp);

    // Staking events
    event StakeDeposited(address indexed user, uint256 amount, uint256 round);
    event NotificationTriggered(uint256 indexed round, uint256 timestamp, uint256 deadline);
    event PostSubmitted(address indexed user, uint256 indexed round, bytes32 contentHash, uint256 timestamp);
    event RoundResolved(uint256 indexed round, uint256 slashedAmount, uint256 rewardPerUser, uint256 punctualUsers);
    event UserSlashed(address indexed user, uint256 indexed round, uint256 amount);
    event RewardClaimed(address indexed user, uint256 indexed round, uint256 amount);
    event StakeWithdrawn(address indexed user, uint256 amount);
    event ParametersUpdated(uint256 stakeAmount, uint256 slashingFraction, uint256 submissionWindow);

    // ========== MODIFIERS ==========

    modifier onlyOwner() {
        require(msg.sender == owner, "Not the owner");
        _;
    }

    modifier hasStake() {
        require(userStakes[msg.sender].isActive, "No active stake");
        require(userStakes[msg.sender].amount >= stakeAmount, "Insufficient stake");
        _;
    }

    modifier roundIsActive() {
        require(roundActive, "No active round");
        require(block.timestamp <= notificationTime + submissionWindow, "Submission window closed");
        _;
    }

    // ========== CONSTRUCTOR ==========

    constructor(address _owner) {
        owner = _owner;
        console.log("ShowUpStaking deployed by:", _owner);
    }

    // ========== USER FUNCTIONS ==========

    /**
     * @notice Deposit stake to participate in ShowUp rounds
     * @dev Users must stake exactly the required amount
     */
    function depositStake() external payable {
        require(msg.value == stakeAmount, "Must stake exact amount");
        require(!userStakes[msg.sender].isActive, "Already staked");

        userStakes[msg.sender] = UserStake({
            amount: msg.value,
            joinedRound: currentRound,
            isActive: true
        });

        emit StakeDeposited(msg.sender, msg.value, currentRound);
        console.log("User staked:", msg.sender, msg.value);
    }

    // ========== GROUP MANAGEMENT FUNCTIONS ==========

    /**
     * @notice Create a new group
     * @param name The name of the group
     * @return groupId The ID of the newly created group
     */
    function createGroup(string memory name) external returns (uint256) {
        require(bytes(name).length > 0, "Group name cannot be empty");
        require(bytes(name).length <= 50, "Group name too long");

        groupCounter++;
        uint256 newGroupId = groupCounter;

        Group storage newGroup = groups[newGroupId];
        newGroup.groupId = newGroupId;
        newGroup.name = name;
        newGroup.creator = msg.sender;
        newGroup.createdAt = block.timestamp;
        newGroup.isActive = true;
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
        require(groupId > 0 && groupId <= groupCounter, "Invalid group ID");
        require(groups[groupId].isActive, "Group is not active");
        require(!isGroupMember[groupId][msg.sender], "Already a member of this group");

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
        require(groupId > 0 && groupId <= groupCounter, "Invalid group ID");
        require(isGroupMember[groupId][msg.sender], "Not a member of this group");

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

        // If creator leaves and group is empty, deactivate it
        if (msg.sender == group.creator && group.memberCount == 0) {
            group.isActive = false;
            emit GroupDeactivated(groupId, block.timestamp);
        }
    }

    /**
     * @notice Submit your ShowUp post with content hash
     * @param contentHash Hash of the post content (image + metadata)
     * @dev Can only be called within the submission window
     */
    function submitPost(bytes32 contentHash) external hasStake roundIsActive {
        require(!submissions[currentRound][msg.sender].submitted, "Already submitted");
        require(contentHash != bytes32(0), "Invalid content hash");

        submissions[currentRound][msg.sender] = Submission({
            contentHash: contentHash,
            timestamp: block.timestamp,
            submitted: true
        });

        roundSubmitters[currentRound].push(msg.sender);

        emit PostSubmitted(msg.sender, currentRound, contentHash, block.timestamp);
        console.log("Post submitted by:", msg.sender);
        console.log("Timestamp:", block.timestamp);
    }

    /**
     * @notice Withdraw stake (only when no active round)
     * @dev Users can withdraw their stake if they're not in an active round
     */
    function withdrawStake() external hasStake {
        require(!roundActive, "Cannot withdraw during active round");

        uint256 amount = userStakes[msg.sender].amount;
        userStakes[msg.sender].isActive = false;
        userStakes[msg.sender].amount = 0;

        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Transfer failed");

        emit StakeWithdrawn(msg.sender, amount);
    }

    // ========== ADMIN FUNCTIONS ==========

    /**
     * @notice Trigger a new ShowUp notification round
     * @dev Only owner can call. Starts a new round and records notification time
     */
    function triggerNotification() external onlyOwner {
        require(!roundActive, "Round already active");

        currentRound++;
        notificationTime = block.timestamp;
        roundActive = true;

        // Record all current stakers as participants
        // Note: In production, you'd want a more efficient way to track this

        emit NotificationTriggered(currentRound, notificationTime, notificationTime + submissionWindow);
        console.log("Round triggered:", currentRound);
        console.log("Notification time:", notificationTime);
    }

    /**
     * @notice Resolve the current round: slash late users and distribute rewards
     * @dev Can only be called after submission window closes
     */
    function resolveRound() external onlyOwner {
        require(roundActive, "No active round");
        require(block.timestamp > notificationTime + submissionWindow, "Submission window still open");

        uint256 totalSlashed = 0;
        uint256 punctualCount = roundSubmitters[currentRound].length;

        // Note: In production, you'd need to iterate through all participants
        // For MVP, we'll slash based on submissions vs known stakers

        // Calculate slashing for late users
        // This is simplified - in production you'd track all participants
        address[] memory submitters = roundSubmitters[currentRound];

        // Distribute rewards to punctual users
        if (punctualCount > 0 && totalSlashed > 0) {
            uint256 rewardPerUser = totalSlashed / punctualCount;

            for (uint256 i = 0; i < submitters.length; i++) {
                address user = submitters[i];
                if (userStakes[user].isActive) {
                    userStakes[user].amount += rewardPerUser;
                    emit RewardClaimed(user, currentRound, rewardPerUser);
                }
            }
        }

        roundActive = false;

        emit RoundResolved(currentRound, totalSlashed, punctualCount > 0 ? totalSlashed / punctualCount : 0, punctualCount);
        console.log("Round resolved:", currentRound);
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
        require(!roundActive, "Cannot update during active round");
        require(_slashingFraction <= 100, "Slashing fraction too high");
        require(_submissionWindow >= 1 minutes, "Window too short");

        stakeAmount = _stakeAmount;
        slashingFraction = _slashingFraction;
        submissionWindow = _submissionWindow;

        emit ParametersUpdated(_stakeAmount, _slashingFraction, _submissionWindow);
    }

    /**
     * @notice Emergency function to cancel current round
     * @dev Only use in case of critical issues
     */
    function cancelRound() external onlyOwner {
        require(roundActive, "No active round");
        roundActive = false;
        console.log("Round cancelled:", currentRound);
    }

    // ========== VIEW FUNCTIONS ==========

    /**
     * @notice Check if user submitted in current round
     */
    function hasSubmitted(address user) external view returns (bool) {
        return submissions[currentRound][user].submitted;
    }

    /**
     * @notice Get submission details for a user in a specific round
     */
    function getSubmission(uint256 round, address user) external view returns (
        bytes32 contentHash,
        uint256 timestamp,
        bool submitted
    ) {
        Submission memory sub = submissions[round][user];
        return (sub.contentHash, sub.timestamp, sub.submitted);
    }

    /**
     * @notice Get number of submissions in current round
     */
    function getSubmissionCount() external view returns (uint256) {
        return roundSubmitters[currentRound].length;
    }

    /**
     * @notice Get time remaining in current submission window
     */
    function getTimeRemaining() external view returns (uint256) {
        if (!roundActive) return 0;
        uint256 deadline = notificationTime + submissionWindow;
        if (block.timestamp >= deadline) return 0;
        return deadline - block.timestamp;
    }

    /**
     * @notice Get user's current stake info
     */
    function getUserStake(address user) external view returns (
        uint256 amount,
        uint256 joinedRound,
        bool isActive
    ) {
        UserStake memory stake = userStakes[user];
        return (stake.amount, stake.joinedRound, stake.isActive);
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
        bool isActive
    ) {
        require(groupId > 0 && groupId <= groupCounter, "Invalid group ID");
        Group memory group = groups[groupId];
        return (
            group.groupId,
            group.name,
            group.creator,
            group.memberCount,
            group.createdAt,
            group.isActive
        );
    }

    /**
     * @notice Get all members of a group
     * @param groupId The ID of the group
     */
    function getGroupMembers(uint256 groupId) external view returns (address[] memory) {
        require(groupId > 0 && groupId <= groupCounter, "Invalid group ID");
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

    // ========== RECEIVE FUNCTION ==========

    receive() external payable {
        rewardPool += msg.value;
    }
}
