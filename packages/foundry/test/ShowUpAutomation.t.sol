// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "forge-std/console.sol";
import "../contracts/ShowUpStaking.sol";
import "../contracts/ChainlinkMocks.sol";
import "../contracts/ShowUpAutomation.sol";

/**
 * @title ShowUpAutomation Test Suite
 * @notice Comprehensive tests for Chainlink-based automation
 */
contract ShowUpAutomationTest is Test {
    // Contracts
    ShowUpStaking public staking;
    VRFCoordinatorV2Mock public vrfCoordinator;
    AutomationRegistryMock public automationRegistry;
    ShowUpAutomation public automation;

    // Test accounts
    address public owner;
    address public groupCreator;
    address public user1;
    address public user2;
    address public user3;

    // Test data
    uint256 public groupId;
    uint256 public constant STAKE_AMOUNT = 0.01 ether;

    // Events to test
    event AutomationRegistered(uint256 indexed groupId, uint256 initialRandomHour);
    event RandomHourRequested(uint256 indexed groupId, uint256 requestId);
    event RandomHourReceived(uint256 indexed groupId, uint256 randomHour);
    event NotificationTriggered(uint256 indexed groupId, uint256 timestamp, uint256 nextHour);

    function setUp() public {
        // Setup accounts
        owner = address(this);
        groupCreator = makeAddr("groupCreator");
        user1 = makeAddr("user1");
        user2 = makeAddr("user2");
        user3 = makeAddr("user3");

        // Fund accounts
        vm.deal(groupCreator, 10 ether);
        vm.deal(user1, 10 ether);
        vm.deal(user2, 10 ether);
        vm.deal(user3, 10 ether);

        // Deploy contracts
        vrfCoordinator = new VRFCoordinatorV2Mock();
        automationRegistry = new AutomationRegistryMock();
        staking = new ShowUpStaking(owner);
        automation = new ShowUpAutomation(address(staking), address(vrfCoordinator));

        // Link contracts
        staking.setAutomationContract(address(automation));

        // Create a test group
        vm.prank(groupCreator);
        groupId = staking.createGroup("Test Group");

        // Users join and stake
        vm.prank(user1);
        staking.joinGroup(groupId);
        vm.prank(user1);
        staking.stakeForGroup{value: STAKE_AMOUNT}(groupId);

        vm.prank(user2);
        staking.joinGroup(groupId);
        vm.prank(user2);
        staking.stakeForGroup{value: STAKE_AMOUNT}(groupId);

        vm.prank(user3);
        staking.joinGroup(groupId);
        vm.prank(user3);
        staking.stakeForGroup{value: STAKE_AMOUNT}(groupId);

        console.log("Setup complete");
        console.log("Group ID:", groupId);
        console.log("Group Creator:", groupCreator);
    }

    // ============================================================================
    // Registration Tests
    // ============================================================================

    function test_RegisterAutomation() public {
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);

        (bool isActive, , , bool waitingForRandomness, ) = automation.getGroupAutomation(groupId);

        assertTrue(isActive, "Automation should be active");
        assertTrue(waitingForRandomness, "Should be waiting for VRF");
    }

    function test_RegisterAutomation_EmitsEvents() public {
        vm.expectEmit(true, true, false, false);
        emit RandomHourRequested(groupId, 1); // requestId will be 1

        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);
    }

    function test_RegisterAutomation_OnlyGroupCreator() public {
        vm.prank(user1);
        vm.expectRevert();
        automation.registerGroupAutomation(groupId);
    }

    function test_RegisterAutomation_CannotRegisterTwice() public {
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);

        vm.prank(groupCreator);
        vm.expectRevert();
        automation.registerGroupAutomation(groupId);
    }

    function test_DeactivateAutomation() public {
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);

        vm.prank(groupCreator);
        automation.deactivateGroupAutomation(groupId);

        (bool isActive, , , , ) = automation.getGroupAutomation(groupId);
        assertFalse(isActive, "Automation should be inactive");
    }

    // ============================================================================
    // VRF Tests
    // ============================================================================

    function test_VRF_FulfillRandomWords() public {
        // Register automation
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);

        // Get the VRF request ID (should be 1 since it's the first request)
        uint256 requestId = 1;

        // Fulfill VRF request with mock data
        vrfCoordinator.fulfillRandomWordsWithMockData(requestId, 1);

        // Check that random hour was set
        (bool isActive, , uint256 nextTriggerHour, bool waitingForRandomness, ) = automation.getGroupAutomation(groupId);

        assertTrue(isActive, "Automation should still be active");
        assertFalse(waitingForRandomness, "Should not be waiting anymore");
        assertTrue(nextTriggerHour < 24, "Random hour should be 0-23");

        console.log("Random hour generated:", nextTriggerHour);
    }

    function test_VRF_RandomHourInRange() public {
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);

        // Fulfill multiple times with different block data to test randomness distribution
        for (uint256 i = 1; i <= 10; i++) {
            // Create new group for each test
            vm.prank(groupCreator);
            uint256 newGroupId = staking.createGroup(string(abi.encodePacked("Group ", i)));

            vm.prank(groupCreator);
            automation.registerGroupAutomation(newGroupId);

            // Warp time to get different randomness
            vm.warp(block.timestamp + i * 100);

            vrfCoordinator.fulfillRandomWordsWithMockData(i + 1, 1);

            (, , uint256 hour, , ) = automation.getGroupAutomation(newGroupId);
            assertTrue(hour < 24, "Hour should be in range 0-23");
            console.log("Test", i, "- Random hour:", hour);
        }
    }

    // ============================================================================
    // Automation Upkeep Tests
    // ============================================================================

    function test_CheckUpkeep_NotNeeded_WaitingForVRF() public {
        // Register but don't fulfill VRF
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);

        bytes memory checkData = abi.encode([groupId]);
        (bool upkeepNeeded, ) = automation.checkUpkeep(checkData);

        assertFalse(upkeepNeeded, "Upkeep not needed while waiting for VRF");
    }

    function test_CheckUpkeep_NotNeeded_WrongHour() public {
        // Register and fulfill VRF
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);
        vrfCoordinator.fulfillRandomWordsWithMockData(1, 1);

        // Get the scheduled hour
        (, , uint256 scheduledHour, , ) = automation.getGroupAutomation(groupId);

        // Warp to a different hour
        uint256 targetHour = (scheduledHour + 5) % 24;
        uint256 currentDay = block.timestamp / 1 days;
        uint256 targetTime = (currentDay * 1 days) + (targetHour * 1 hours);
        vm.warp(targetTime);

        bytes memory checkData = abi.encode([groupId]);
        (bool upkeepNeeded, ) = automation.checkUpkeep(checkData);

        assertFalse(upkeepNeeded, "Upkeep not needed at wrong hour");
    }

    function test_CheckUpkeep_Needed_CorrectHour() public {
        // Register and fulfill VRF
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);
        vrfCoordinator.fulfillRandomWordsWithMockData(1, 1);

        // Get the scheduled hour
        (, , uint256 scheduledHour, , ) = automation.getGroupAutomation(groupId);

        // Warp to the scheduled hour
        uint256 currentDay = block.timestamp / 1 days;
        uint256 targetTime = (currentDay * 1 days) + (scheduledHour * 1 hours) + 10 minutes;
        vm.warp(targetTime);

        bytes memory checkData = abi.encode([groupId]);
        (bool upkeepNeeded, ) = automation.checkUpkeep(checkData);

        assertTrue(upkeepNeeded, "Upkeep needed at scheduled hour");
    }

    function test_PerformUpkeep_TriggersNotification() public {
        // Setup: Register and fulfill VRF
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);
        vrfCoordinator.fulfillRandomWordsWithMockData(1, 1);

        // Get scheduled hour and warp to it
        (, , uint256 scheduledHour, , ) = automation.getGroupAutomation(groupId);
        uint256 currentDay = block.timestamp / 1 days;
        uint256 targetTime = (currentDay * 1 days) + (scheduledHour * 1 hours) + 10 minutes;
        vm.warp(targetTime);

        // Perform upkeep
        bytes memory performData = abi.encode([groupId]);
        automation.performUpkeep(performData);

        // Check that notification was triggered on staking contract
        (uint256 roundNumber, uint256 notificationTime, bool isActive) = staking.activeGroupRounds(groupId);

        assertTrue(isActive, "Round should be active");
        assertEq(notificationTime, block.timestamp, "Notification time should match");
        assertEq(roundNumber, 1, "Should be round 1");
    }

    function test_PerformUpkeep_RequestsNextRandomHour() public {
        // Setup: Register and fulfill VRF
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);
        vrfCoordinator.fulfillRandomWordsWithMockData(1, 1);

        // Warp to scheduled hour
        (, , uint256 scheduledHour, , ) = automation.getGroupAutomation(groupId);
        uint256 currentDay = block.timestamp / 1 days;
        uint256 targetTime = (currentDay * 1 days) + (scheduledHour * 1 hours) + 10 minutes;
        vm.warp(targetTime);

        // Perform upkeep
        bytes memory performData = abi.encode([groupId]);
        automation.performUpkeep(performData);

        // Check that we're waiting for new VRF
        (, , , bool waitingForRandomness, ) = automation.getGroupAutomation(groupId);
        assertTrue(waitingForRandomness, "Should be waiting for next random hour");
    }

    function test_PerformUpkeep_CannotTriggerSameDayTwice() public {
        // Setup and first trigger
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);
        vrfCoordinator.fulfillRandomWordsWithMockData(1, 1);

        (, , uint256 scheduledHour, , ) = automation.getGroupAutomation(groupId);
        uint256 currentDay = block.timestamp / 1 days;
        uint256 targetTime = (currentDay * 1 days) + (scheduledHour * 1 hours) + 10 minutes;
        vm.warp(targetTime);

        bytes memory performData = abi.encode([groupId]);
        automation.performUpkeep(performData);

        // Try to trigger again in same hour
        vm.warp(block.timestamp + 30 minutes);
        bytes memory checkData = abi.encode([groupId]);
        (bool upkeepNeeded, ) = automation.checkUpkeep(checkData);

        assertFalse(upkeepNeeded, "Should not trigger twice on same day");
    }

    // ============================================================================
    // Manual Trigger Tests
    // ============================================================================

    function test_ManualTrigger() public {
        // Register and fulfill VRF
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);
        vrfCoordinator.fulfillRandomWordsWithMockData(1, 1);

        // Manual trigger (testing shortcut)
        vm.prank(groupCreator);
        automation.manualTrigger(groupId);

        // Check round was created
        (, , bool isActive) = staking.activeGroupRounds(groupId);
        assertTrue(isActive, "Round should be active after manual trigger");
    }

    function test_ManualTrigger_OnlyGroupCreator() public {
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);
        vrfCoordinator.fulfillRandomWordsWithMockData(1, 1);

        vm.prank(user1);
        vm.expectRevert();
        automation.manualTrigger(groupId);
    }

    // ============================================================================
    // Time Calculation Tests
    // ============================================================================

    function test_GetGroupAutomation_TimeUntilNextTrigger() public {
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);
        vrfCoordinator.fulfillRandomWordsWithMockData(1, 1);

        (, , uint256 nextHour, , uint256 timeUntil) = automation.getGroupAutomation(groupId);

        assertTrue(timeUntil > 0, "Should have time until trigger");
        assertTrue(timeUntil <= 24 hours, "Time should be within 24 hours");

        console.log("Next trigger hour:", nextHour);
        console.log("Time until trigger (hours):", timeUntil / 1 hours);
        console.log("Time until trigger (minutes):", (timeUntil % 1 hours) / 1 minutes);
    }

    function test_TimeCalculation_NextDayIfPassed() public {
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);

        // Set random hour to 10 AM
        uint256[] memory randomWords = new uint256[](1);
        randomWords[0] = 10; // 10 AM
        vrfCoordinator.fulfillRandomWords(1, randomWords);

        // Warp to 3 PM same day (past the trigger time)
        uint256 currentDay = block.timestamp / 1 days;
        uint256 targetTime = (currentDay * 1 days) + (15 * 1 hours); // 3 PM
        vm.warp(targetTime);

        (, , , , uint256 timeUntil) = automation.getGroupAutomation(groupId);

        // Should target 10 AM tomorrow (19 hours from 3 PM today)
        uint256 expectedTime = 19 hours;
        assertEq(timeUntil, expectedTime, "Should target next day if hour passed");
    }

    // ============================================================================
    // Full Cycle Test
    // ============================================================================

    function test_FullCycle_AutomationTriggersNotificationDaily() public {
        console.log("\n=== Full Cycle Test: Daily Automated Notifications ===\n");

        // Day 1: Register automation
        console.log("Day 1: Registering automation");
        vm.prank(groupCreator);
        automation.registerGroupAutomation(groupId);

        // Fulfill VRF to set hour (let's say it returns hour 14 = 2 PM)
        uint256[] memory randomWords = new uint256[](1);
        randomWords[0] = 14; // 2 PM
        vrfCoordinator.fulfillRandomWords(1, randomWords);

        console.log("Random hour set to: 14 (2 PM)");

        // Day 1: Warp to 2 PM and trigger
        uint256 day1 = block.timestamp / 1 days;
        uint256 triggerTime1 = (day1 * 1 days) + (14 * 1 hours);
        vm.warp(triggerTime1);

        console.log("Day 1: Warping to 2 PM");
        bytes memory performData = abi.encode([groupId]);
        automation.performUpkeep(performData);

        // Check round 1 active
        (uint256 round, , bool active) = staking.activeGroupRounds(groupId);
        assertEq(round, 1, "Should be round 1");
        assertTrue(active, "Round 1 should be active");
        console.log("Round 1 triggered successfully");

        // Fulfill next VRF (hour 18 = 6 PM)
        randomWords[0] = 18;
        vrfCoordinator.fulfillRandomWords(2, randomWords);
        console.log("Next random hour set to: 18 (6 PM)");

        // Users submit posts for round 1
        vm.warp(triggerTime1 + 1 minutes);
        vm.prank(user1);
        staking.submitPost(groupId, keccak256("user1_post_day1"));
        vm.prank(user2);
        staking.submitPost(groupId, keccak256("user2_post_day1"));
        console.log("Users submitted posts");

        // Resolve round 1
        vm.warp(triggerTime1 + 3 minutes);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);
        console.log("Round 1 resolved");

        // Day 2: Warp to 6 PM and trigger
        uint256 day2 = day1 + 1;
        uint256 triggerTime2 = (day2 * 1 days) + (18 * 1 hours);
        vm.warp(triggerTime2);

        console.log("\nDay 2: Warping to 6 PM");
        automation.performUpkeep(performData);

        // Check round 2 active
        (round, , active) = staking.activeGroupRounds(groupId);
        assertEq(round, 2, "Should be round 2");
        assertTrue(active, "Round 2 should be active");
        console.log("Round 2 triggered successfully");

        console.log("\n=== Full Cycle Test Complete ===\n");
    }

    // ============================================================================
    // Admin Tests
    // ============================================================================

    function test_UpdateVRFConfig() public {
        bytes32 newKeyHash = bytes32(uint256(123));
        uint64 newSubId = 456;

        automation.updateVRFConfig(newKeyHash, newSubId, 5, 300000);

        assertEq(automation.keyHash(), newKeyHash, "Key hash should update");
        assertEq(automation.subscriptionId(), newSubId, "Sub ID should update");
    }

    function test_UpdateVRFConfig_OnlyOwner() public {
        vm.prank(user1);
        vm.expectRevert();
        automation.updateVRFConfig(bytes32(0), 0, 3, 200000);
    }

    function test_GlobalPause() public {
        automation.toggleGlobalPause();
        assertTrue(automation.globalPause(), "Should be paused");

        vm.prank(groupCreator);
        vm.expectRevert();
        automation.registerGroupAutomation(groupId);
    }

    function test_TransferOwnership() public {
        address newOwner = makeAddr("newOwner");
        automation.transferOwnership(newOwner);
        assertEq(automation.owner(), newOwner, "Ownership should transfer");
    }
}
