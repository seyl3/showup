//SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

import "forge-std/console.sol";
import "@chainlink/contracts/src/v0.8/vrf/VRFConsumerBaseV2.sol";
import "@chainlink/contracts/src/v0.8/vrf/interfaces/VRFCoordinatorV2Interface.sol";
import "@chainlink/contracts/src/v0.8/automation/AutomationCompatible.sol";

/**
 * @title ShowUpStakingWithOracles
 * @notice Enhanced ShowUp staking contract with Chainlink VRF for random notification times
 *         and Chainlink Automation for automatic triggering
 * @dev Combines the original staking logic with:
 *      1. Chainlink VRF for generating random notification times
 *      2. Chainlink Automation for triggering notifications automatically
 */
contract ShowUpStakingWithOracles is VRFConsumerBaseV2, AutomationCompatibleInterface {
    // ========== CHAINLINK VRF CONFIGURATION ==========

    VRFCoordinatorV2Interface public immutable vrfCoordinator;
    uint64 public subscriptionId;
    bytes32 public keyHash; // Gas lane
    uint32 public callbackGasLimit = 200000;
    uint16 public requestConfirmations = 3;
    uint32 public numWords = 1; // We only need one random number

    // Mapping from VRF request ID to group ID
    mapping(uint256 => uint256) public requestIdToGroupId;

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
    error NotScheduledYet();
    error TooEarlyToTrigger();

    // ========== STATE VARIABLES ==========

    address public immutable owner;

    // Staking parameters
    uint256 public stakeAmount = 0.01 ether;
    uint256 public slashingFraction = 30; // 30%
    uint256 public submissionWindow = 2 minutes;

    // Random notification scheduling
    struct NotificationSchedule {
        bool isScheduled;
        uint256 scheduledTime;
        uint256 randomness; // For verification
        bool hasTriggered;
    }

    mapping(uint256 => NotificationSchedule) public groupSchedules;

    // Minimum and maximum time window for random notifications
    // e.g., notifications can happen between 8am-10pm
    uint256 public minNotificationDelay = 8 hours;
    uint256 public maxNotificationDelay = 14 hours;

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
    mapping(address => uint256[]) public userGroups;
    mapping(uint256 => mapping(address => bool)) public isGroupMember;

    // Per-group staking
    struct GroupStake {
        uint256 amount;
        bool isActive;
    }
    mapping(uint256 => mapping(address => GroupStake)) public groupStakes;

    // Per-group rounds
    struct GroupRound {
        uint256 roundNumber;
        uint256 notificationTime;
        bool isActive;
        address[] notifiedMembers;
        address[] participants;
        address[] submitters;
    }
    mapping(uint256 => uint256) public groupRoundCounter;
    mapping(uint256 => GroupRound) public activeGroupRounds;

    // Submission tracking
    struct Submission {
        bytes32 contentHash;
        uint256 timestamp;
        bool submitted;
    }
    mapping(uint256 => mapping(uint256 => mapping(address => Submission))) public groupRoundSubmissions;

    // ========== EVENTS ==========

    // Original events
    event GroupCreated(uint256 indexed groupId, string name, address indexed creator, uint256 timestamp);
    event UserJoinedGroup(uint256 indexed groupId, address indexed user, uint256 timestamp);
    event UserLeftGroup(uint256 indexed groupId, address indexed user, uint256 timestamp);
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

    // New Chainlink events
    event RandomnessRequested(uint256 indexed groupId, uint256 indexed requestId);
    event NotificationScheduled(uint256 indexed groupId, uint256 scheduledTime, uint256 randomness);
    event AutomationTriggered(uint256 indexed groupId, uint256 timestamp);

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

    modifier hasGroupStake(uint256 groupId) {
        if (!groupStakes[groupId][msg.sender].isActive) revert NoActiveStake();
        if (groupStakes[groupId][msg.sender].amount < stakeAmount) revert InsufficientStake();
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

    constructor(
        address _owner,
        address _vrfCoordinator,
        uint64 _subscriptionId,
        bytes32 _keyHash
    ) VRFConsumerBaseV2(_vrfCoordinator) {
        owner = _owner;
        vrfCoordinator = VRFCoordinatorV2Interface(_vrfCoordinator);
        subscriptionId = _subscriptionId;
        keyHash = _keyHash;
        console.log("ShowUpStaking with Oracles deployed by:", _owner);
    }

    // ========== CHAINLINK VRF FUNCTIONS ==========

    /**
     * @notice Request a random notification time for a group
     * @param groupId The group to schedule notification for
     * @dev Only group creator can request. Costs LINK tokens.
     */
    function scheduleRandomNotification(uint256 groupId)
        external
        onlyGroupCreator(groupId)
        returns (uint256 requestId)
    {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        if (activeGroupRounds[groupId].isActive) revert RoundAlreadyActive();

        // Request randomness from Chainlink VRF
        requestId = vrfCoordinator.requestRandomWords(
            keyHash,
            subscriptionId,
            requestConfirmations,
            callbackGasLimit,
            numWords
        );

        requestIdToGroupId[requestId] = groupId;

        emit RandomnessRequested(groupId, requestId);
        console.log("Randomness requested for group:", groupId);
        console.log("Request ID:", requestId);
    }

    /**
     * @notice Callback function called by Chainlink VRF with random number
     * @param requestId The request ID from VRF
     * @param randomWords Array of random numbers (we only use the first one)
     */
    function fulfillRandomWords(
        uint256 requestId,
        uint256[] memory randomWords
    ) internal override {
        uint256 groupId = requestIdToGroupId[requestId];
        uint256 randomness = randomWords[0];

        // Calculate random time within allowed window
        // randomness % (max - min) gives us a value between 0 and (max - min)
        // Adding min gives us a value between min and max
        uint256 delay = minNotificationDelay +
            (randomness % (maxNotificationDelay - minNotificationDelay));

        uint256 scheduledTime = block.timestamp + delay;

        // Store the schedule
        groupSchedules[groupId] = NotificationSchedule({
            isScheduled: true,
            scheduledTime: scheduledTime,
            randomness: randomness,
            hasTriggered: false
        });

        emit NotificationScheduled(groupId, scheduledTime, randomness);
        console.log("Notification scheduled for group:", groupId);
        console.log("Scheduled time:", scheduledTime);
        console.log("Delay:", delay);
    }

    // ========== CHAINLINK AUTOMATION FUNCTIONS ==========

    /**
     * @notice Check if any group needs its notification triggered
     * @dev Called by Chainlink Automation nodes off-chain
     * @return upkeepNeeded True if a notification should be triggered
     * @return performData Encoded group ID that needs triggering
     */
    function checkUpkeep(bytes calldata /* checkData */)
        external
        view
        override
        returns (bool upkeepNeeded, bytes memory performData)
    {
        // Check all groups to see if any need notification
        for (uint256 i = 1; i <= groupCounter; i++) {
            NotificationSchedule memory schedule = groupSchedules[i];

            // Check if this group has a scheduled notification that's ready
            if (
                schedule.isScheduled &&
                !schedule.hasTriggered &&
                block.timestamp >= schedule.scheduledTime &&
                !activeGroupRounds[i].isActive &&
                groups[i].memberCount > 0
            ) {
                return (true, abi.encode(i));
            }
        }

        return (false, "");
    }

    /**
     * @notice Trigger notification for a group (called by Chainlink Automation)
     * @param performData Encoded group ID
     */
    function performUpkeep(bytes calldata performData) external override {
        uint256 groupId = abi.decode(performData, (uint256));

        NotificationSchedule storage schedule = groupSchedules[groupId];

        // Verify it's time to trigger
        if (!schedule.isScheduled) revert NotScheduledYet();
        if (block.timestamp < schedule.scheduledTime) revert TooEarlyToTrigger();
        if (schedule.hasTriggered) revert RoundAlreadyActive();

        // Mark as triggered
        schedule.hasTriggered = true;

        // Trigger the notification
        _triggerNotification(groupId);

        emit AutomationTriggered(groupId, block.timestamp);
    }

    /**
     * @notice Internal function to trigger notification (used by both manual and automation)
     */
    function _triggerNotification(uint256 groupId) internal {
        if (groupId == 0 || groupId > groupCounter) revert InvalidGroupId();
        if (activeGroupRounds[groupId].isActive) revert RoundAlreadyActive();

        groupRoundCounter[groupId]++;
        uint256 newRound = groupRoundCounter[groupId];

        GroupRound storage round = activeGroupRounds[groupId];
        round.roundNumber = newRound;
        round.notificationTime = block.timestamp;
        round.isActive = true;

        delete round.notifiedMembers;
        delete round.participants;
        delete round.submitters;

        address[] memory members = groups[groupId].members;
        for (uint256 i = 0; i < members.length; i++) {
            address member = members[i];
            GroupStake memory stake = groupStakes[groupId][member];

            round.notifiedMembers.push(member);

            if (stake.isActive && stake.amount >= stakeAmount) {
                round.participants.push(member);
                emit UserNotifiedCanParticipate(groupId, newRound, member);
            } else {
                uint256 currentStake = stake.amount;
                uint256 deficit = currentStake < stakeAmount ? stakeAmount - currentStake : stakeAmount;
                emit UserNotifiedInsufficientStake(groupId, newRound, member, currentStake, deficit);
            }
        }

        emit NotificationTriggered(groupId, newRound, block.timestamp, block.timestamp + submissionWindow);
        console.log("Round triggered for group:", groupId);
        console.log("Round number:", newRound);
    }

    /**
     * @notice Manual trigger (for testing or if automation fails)
     * @param groupId The group to trigger
     */
    function triggerNotificationManual(uint256 groupId)
        external
        onlyGroupCreator(groupId)
    {
        _triggerNotification(groupId);
    }

    // ========== GROUP MANAGEMENT FUNCTIONS ==========
    // (Keep all your original functions below - createGroup, joinGroup, etc.)
    // I'll just add the critical ones for the example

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

        newGroup.members.push(msg.sender);
        isGroupMember[newGroupId][msg.sender] = true;
        userGroups[msg.sender].push(newGroupId);

        emit GroupCreated(newGroupId, name, msg.sender, block.timestamp);
        console.log("Group created:", newGroupId);

        return newGroupId;
    }

    // ... (add all other functions from original contract)

    // ========== VIEW FUNCTIONS ==========

    function getNotificationSchedule(uint256 groupId)
        external
        view
        returns (
            bool isScheduled,
            uint256 scheduledTime,
            uint256 randomness,
            bool hasTriggered
        )
    {
        NotificationSchedule memory schedule = groupSchedules[groupId];
        return (
            schedule.isScheduled,
            schedule.scheduledTime,
            schedule.randomness,
            schedule.hasTriggered
        );
    }

    function getTimeUntilNotification(uint256 groupId)
        external
        view
        returns (uint256)
    {
        NotificationSchedule memory schedule = groupSchedules[groupId];
        if (!schedule.isScheduled || schedule.hasTriggered) {
            return 0;
        }
        if (block.timestamp >= schedule.scheduledTime) {
            return 0;
        }
        return schedule.scheduledTime - block.timestamp;
    }
}
