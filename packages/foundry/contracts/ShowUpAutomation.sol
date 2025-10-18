// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./ChainlinkMocks.sol";

/**
 * @title ShowUpAutomation
 * @notice Automated notification system using Chainlink VRF and Automation
 * @dev Triggers notifications once per day at a random hour for each group
 *
 * How it works:
 * 1. Group creator registers their group for automation
 * 2. VRF generates a random hour (0-23) for the first notification
 * 3. Automation checks every hour if it's time to trigger
 * 4. When triggered, VRF generates the next random hour
 * 5. Cycle repeats daily
 */

interface IShowUpStaking {
    function triggerNotification(uint256 groupId) external;
    function getGroupCreator(uint256 groupId) external view returns (address);
    function groupExists(uint256 groupId) external view returns (bool);
}

contract ShowUpAutomation is VRFConsumerBaseV2, AutomationCompatibleInterface {
    // ============================================================================
    // State Variables
    // ============================================================================

    IShowUpStaking public showUpStaking;
    VRFCoordinatorV2Interface public vrfCoordinator;

    // VRF Configuration
    bytes32 public keyHash;
    uint64 public subscriptionId;
    uint16 public requestConfirmations = 3;
    uint32 public callbackGasLimit = 200000;
    uint32 public numWords = 1;

    // Automation state
    struct GroupAutomation {
        bool isActive;
        uint256 lastTriggerTime;
        uint256 nextTriggerHour; // 0-23, hour of day when next trigger should occur
        bool waitingForRandomness; // True if we requested VRF but haven't received yet
        uint256 pendingRequestId; // VRF request ID if waiting
    }

    mapping(uint256 => GroupAutomation) public groupAutomations;
    mapping(uint256 => uint256) public vrfRequestIdToGroupId; // VRF request ID -> group ID

    // Admin
    address public owner;
    bool public globalPause; // Emergency pause all automation

    // ============================================================================
    // Events
    // ============================================================================

    event AutomationRegistered(uint256 indexed groupId, uint256 initialRandomHour);
    event AutomationDeactivated(uint256 indexed groupId);
    event NotificationTriggered(uint256 indexed groupId, uint256 timestamp, uint256 nextHour);
    event RandomHourRequested(uint256 indexed groupId, uint256 requestId);
    event RandomHourReceived(uint256 indexed groupId, uint256 randomHour);
    event GlobalPauseToggled(bool isPaused);

    // ============================================================================
    // Errors
    // ============================================================================

    error OnlyOwner();
    error OnlyGroupCreator();
    error GroupNotFound();
    error AutomationAlreadyActive();
    error AutomationNotActive();
    error GloballyPaused();

    // ============================================================================
    // Constructor
    // ============================================================================

    constructor(
        address _showUpStaking,
        address _vrfCoordinator
    ) VRFConsumerBaseV2(_vrfCoordinator) {
        showUpStaking = IShowUpStaking(_showUpStaking);
        vrfCoordinator = VRFCoordinatorV2Interface(_vrfCoordinator);
        owner = msg.sender;
    }

    // ============================================================================
    // Modifiers
    // ============================================================================

    modifier onlyOwner() {
        if (msg.sender != owner) revert OnlyOwner();
        _;
    }

    modifier onlyGroupCreator(uint256 groupId) {
        if (msg.sender != showUpStaking.getGroupCreator(groupId)) revert OnlyGroupCreator();
        _;
    }

    modifier notPaused() {
        if (globalPause) revert GloballyPaused();
        _;
    }

    // ============================================================================
    // Main Functions - Group Creator Interface
    // ============================================================================

    /**
     * @notice Register a group for automated notifications
     * @param groupId The group ID to automate
     * @dev Group creator can enable automation for their group
     */
    function registerGroupAutomation(uint256 groupId) external onlyGroupCreator(groupId) notPaused {
        if (!showUpStaking.groupExists(groupId)) revert GroupNotFound();
        if (groupAutomations[groupId].isActive) revert AutomationAlreadyActive();

        // Request random hour from VRF for first trigger
        uint256 requestId = vrfCoordinator.requestRandomWords(
            keyHash,
            subscriptionId,
            requestConfirmations,
            callbackGasLimit,
            numWords
        );

        // Initialize automation state
        groupAutomations[groupId] = GroupAutomation({
            isActive: true,
            lastTriggerTime: 0, // Never triggered yet
            nextTriggerHour: 0, // Will be set when VRF responds
            waitingForRandomness: true,
            pendingRequestId: requestId
        });

        vrfRequestIdToGroupId[requestId] = groupId;

        emit AutomationRegistered(groupId, requestId);
        emit RandomHourRequested(groupId, requestId);
    }

    /**
     * @notice Deactivate automation for a group
     * @param groupId The group ID to deactivate
     */
    function deactivateGroupAutomation(uint256 groupId) external onlyGroupCreator(groupId) {
        if (!groupAutomations[groupId].isActive) revert AutomationNotActive();

        groupAutomations[groupId].isActive = false;

        emit AutomationDeactivated(groupId);
    }

    // ============================================================================
    // Chainlink VRF - Random Hour Generation
    // ============================================================================

    /**
     * @notice Callback function used by VRF Coordinator
     * @param requestId The request ID from VRF
     * @param randomWords The random values from VRF
     */
    function fulfillRandomWords(
        uint256 requestId,
        uint256[] memory randomWords
    ) internal override {
        uint256 groupId = vrfRequestIdToGroupId[requestId];

        // Convert random word to hour (0-23)
        uint256 randomHour = randomWords[0] % 24;

        GroupAutomation storage automation = groupAutomations[groupId];
        automation.nextTriggerHour = randomHour;
        automation.waitingForRandomness = false;
        automation.pendingRequestId = 0;

        emit RandomHourReceived(groupId, randomHour);
    }

    // ============================================================================
    // Chainlink Automation - Upkeep Functions
    // ============================================================================

    /**
     * @notice Check if upkeep is needed (called by Chainlink Automation)
     * @param checkData Additional data (can include specific group IDs to check)
     * @return upkeepNeeded True if any group needs notification
     * @return performData Encoded group IDs that need triggering
     */
    function checkUpkeep(
        bytes calldata checkData
    ) external view override returns (bool upkeepNeeded, bytes memory performData) {
        if (globalPause) {
            return (false, "");
        }

        // Get current hour (0-23)
        uint256 currentHour = (block.timestamp / 1 hours) % 24;
        uint256 currentDay = block.timestamp / 1 days;

        // Collect groups that need triggering
        uint256[] memory groupsToTrigger = new uint256[](100); // Max 100 groups per upkeep
        uint256 count = 0;

        // Check specific groups if provided, otherwise we'd need to track all registered groups
        // For simplicity, checkData should contain group IDs to check
        if (checkData.length > 0) {
            uint256[] memory groupIdsToCheck = abi.decode(checkData, (uint256[]));

            for (uint256 i = 0; i < groupIdsToCheck.length && count < 100; i++) {
                uint256 groupId = groupIdsToCheck[i];
                GroupAutomation memory automation = groupAutomations[groupId];

                if (shouldTriggerNotification(groupId, automation, currentHour, currentDay)) {
                    groupsToTrigger[count] = groupId;
                    count++;
                }
            }
        }

        if (count > 0) {
            // Resize array to actual count
            uint256[] memory result = new uint256[](count);
            for (uint256 i = 0; i < count; i++) {
                result[i] = groupsToTrigger[i];
            }
            return (true, abi.encode(result));
        }

        return (false, "");
    }

    /**
     * @notice Perform upkeep (called by Chainlink Automation)
     * @param performData Encoded group IDs to trigger
     */
    function performUpkeep(bytes calldata performData) external override notPaused {
        uint256[] memory groupIds = abi.decode(performData, (uint256[]));

        for (uint256 i = 0; i < groupIds.length; i++) {
            triggerGroupNotification(groupIds[i]);
        }
    }

    // ============================================================================
    // Helper Functions
    // ============================================================================

    /**
     * @notice Check if a group should trigger notification
     */
    function shouldTriggerNotification(
        uint256 groupId,
        GroupAutomation memory automation,
        uint256 currentHour,
        uint256 currentDay
    ) internal pure returns (bool) {
        // Not active or waiting for VRF
        if (!automation.isActive || automation.waitingForRandomness) {
            return false;
        }

        // Check if we're at the scheduled hour
        if (currentHour != automation.nextTriggerHour) {
            return false;
        }

        // Check if we already triggered today
        uint256 lastTriggerDay = automation.lastTriggerTime / 1 days;
        if (lastTriggerDay == currentDay) {
            return false;
        }

        return true;
    }

    /**
     * @notice Trigger notification for a specific group
     */
    function triggerGroupNotification(uint256 groupId) internal {
        GroupAutomation storage automation = groupAutomations[groupId];

        // Double-check it should trigger
        uint256 currentHour = (block.timestamp / 1 hours) % 24;
        uint256 currentDay = block.timestamp / 1 days;

        if (!shouldTriggerNotification(groupId, automation, currentHour, currentDay)) {
            return;
        }

        // Trigger the notification on ShowUpStaking
        showUpStaking.triggerNotification(groupId);

        // Update state
        automation.lastTriggerTime = block.timestamp;

        // Request next random hour
        uint256 requestId = vrfCoordinator.requestRandomWords(
            keyHash,
            subscriptionId,
            requestConfirmations,
            callbackGasLimit,
            numWords
        );

        automation.waitingForRandomness = true;
        automation.pendingRequestId = requestId;
        vrfRequestIdToGroupId[requestId] = groupId;

        emit NotificationTriggered(groupId, block.timestamp, automation.nextTriggerHour);
        emit RandomHourRequested(groupId, requestId);
    }

    // ============================================================================
    // Manual Trigger (for testing)
    // ============================================================================

    /**
     * @notice Manually trigger notification for a group (testing only)
     * @param groupId Group to trigger
     */
    function manualTrigger(uint256 groupId) external onlyGroupCreator(groupId) {
        require(groupAutomations[groupId].isActive, "Automation not active");
        triggerGroupNotification(groupId);
    }

    // ============================================================================
    // View Functions
    // ============================================================================

    /**
     * @notice Get automation details for a group
     */
    function getGroupAutomation(uint256 groupId) external view returns (
        bool isActive,
        uint256 lastTriggerTime,
        uint256 nextTriggerHour,
        bool waitingForRandomness,
        uint256 timeUntilNextTrigger
    ) {
        GroupAutomation memory automation = groupAutomations[groupId];

        // Calculate time until next trigger
        uint256 timeUntil = 0;
        if (automation.isActive && !automation.waitingForRandomness) {
            uint256 currentHour = (block.timestamp / 1 hours) % 24;
            uint256 currentTimestamp = block.timestamp;
            uint256 startOfDay = (currentTimestamp / 1 days) * 1 days;
            uint256 targetTimestamp = startOfDay + (automation.nextTriggerHour * 1 hours);

            // If target hour has passed today, aim for tomorrow
            if (targetTimestamp <= currentTimestamp) {
                targetTimestamp += 1 days;
            }

            timeUntil = targetTimestamp - currentTimestamp;
        }

        return (
            automation.isActive,
            automation.lastTriggerTime,
            automation.nextTriggerHour,
            automation.waitingForRandomness,
            timeUntil
        );
    }

    /**
     * @notice Check if a specific group needs triggering right now
     */
    function checkGroupUpkeep(uint256 groupId) external view returns (bool needsUpkeep) {
        GroupAutomation memory automation = groupAutomations[groupId];
        uint256 currentHour = (block.timestamp / 1 hours) % 24;
        uint256 currentDay = block.timestamp / 1 days;

        return shouldTriggerNotification(groupId, automation, currentHour, currentDay);
    }

    // ============================================================================
    // Admin Functions
    // ============================================================================

    /**
     * @notice Update VRF configuration
     */
    function updateVRFConfig(
        bytes32 _keyHash,
        uint64 _subscriptionId,
        uint16 _requestConfirmations,
        uint32 _callbackGasLimit
    ) external onlyOwner {
        keyHash = _keyHash;
        subscriptionId = _subscriptionId;
        requestConfirmations = _requestConfirmations;
        callbackGasLimit = _callbackGasLimit;
    }

    /**
     * @notice Emergency pause all automation
     */
    function toggleGlobalPause() external onlyOwner {
        globalPause = !globalPause;
        emit GlobalPauseToggled(globalPause);
    }

    /**
     * @notice Transfer ownership
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Invalid address");
        owner = newOwner;
    }
}
