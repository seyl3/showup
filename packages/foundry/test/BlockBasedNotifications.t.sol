// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "forge-std/console.sol";
import "../contracts/ShowUpStaking.sol";

/**
 * @title BlockBasedNotifications Test Suite
 * @notice Comprehensive tests for block-based daily notification system
 * @dev Tests the new timing system that uses block.number instead of oracles
 */
contract BlockBasedNotificationsTest is Test {
    ShowUpStaking public staking;

    // Test accounts
    address public owner;
    address public groupCreator;
    address public user1;
    address public user2;
    address public user3;

    // Test data
    uint256 public groupId;
    uint256 public constant STAKE_AMOUNT = 0.01 ether;

    // Block timing constants (from contract)
    uint256 public constant BLOCKS_PER_DAY = 7200;
    uint256 public constant SUBMISSION_WINDOW_BLOCKS = 10;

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

        // Deploy contract
        staking = new ShowUpStaking(owner);

        // Create a test group
        vm.prank(groupCreator);
        groupId = staking.createGroup("Block Test Group");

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

        console.log("Setup complete - Block:", block.number);
    }

    // ============================================================================
    // Test 1: First Trigger (Can Trigger Anytime)
    // ============================================================================

    function test_FirstTrigger_CanTriggerAnytime() public {
        console.log("\n=== Test: First Trigger Can Happen Anytime ===");

        // Check that lastTriggerBlock is 0 (never triggered)
        assertEq(staking.lastTriggerBlock(groupId), 0, "Should not have triggered yet");

        // Trigger notification (first time)
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // Verify trigger succeeded
        (, , uint256 notifBlock, , bool isActive) = staking.activeGroupRounds(groupId);
        assertTrue(isActive, "Round should be active");
        assertEq(notifBlock, block.number, "Should record current block");
        assertEq(staking.lastTriggerBlock(groupId), block.number, "Should update lastTriggerBlock");

        console.log("First trigger succeeded at block:", block.number);
    }

    function test_FirstTrigger_SetsLastTriggerBlock() public {
        uint256 startBlock = block.number;

        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        assertEq(staking.lastTriggerBlock(groupId), startBlock, "Should set lastTriggerBlock");
    }

    // ============================================================================
    // Test 2: Daily Timer Enforcement
    // ============================================================================

    function test_SecondTrigger_TooEarly_Reverts() public {
        console.log("\n=== Test: Cannot Trigger Before 7200 Blocks ===");

        // First trigger
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);
        uint256 firstBlock = block.number;

        // Resolve round to allow next trigger
        vm.roll(block.number + SUBMISSION_WINDOW_BLOCKS + 1);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);

        // Try to trigger too early (before 7200 blocks)
        vm.roll(firstBlock + 100); // Only 100 blocks later
        vm.prank(groupCreator);
        vm.expectRevert(ShowUpStaking.TooEarlyToTrigger.selector);
        staking.triggerNotification(groupId);

        console.log("Correctly reverted when trying to trigger at block:", block.number);
        console.log("Need to wait until block:", firstBlock + BLOCKS_PER_DAY);
    }

    function test_SecondTrigger_ExactlyAfter7200Blocks_Succeeds() public {
        console.log("\n=== Test: Can Trigger Exactly at 7200 Blocks ===");

        // First trigger
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // Resolve first round
        vm.roll(block.number + SUBMISSION_WINDOW_BLOCKS + 1);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);

        // Wait exactly 7200 blocks from last trigger
        uint256 lastTrigger = staking.lastTriggerBlock(groupId);
        vm.roll(lastTrigger + BLOCKS_PER_DAY);

        // Should succeed
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        console.log("Successfully triggered at block:", block.number);
        console.log("Blocks since first trigger:", block.number - lastTrigger);
    }

    function test_SecondTrigger_AnytimeAfterCooldown_Succeeds() public {
        console.log("\n=== Test: Can Trigger Anytime After Cooldown ===");

        // First trigger at block 1000
        vm.roll(1000);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // Resolve first round
        vm.roll(1000 + SUBMISSION_WINDOW_BLOCKS + 1);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);

        // Test triggering exactly at cooldown end (block 8200)
        vm.roll(8200);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);
        console.log("Trigger succeeded at cooldown end: block", block.number);

        // Resolve to test next position
        vm.roll(8200 + SUBMISSION_WINDOW_BLOCKS + 1);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);

        // Test triggering 5 blocks after cooldown (block 15405)
        vm.roll(15405); // 8200 + 7200 + 5
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);
        console.log("Trigger succeeded 5 blocks after cooldown: block", block.number);

        // Resolve to test next position
        vm.roll(15405 + SUBMISSION_WINDOW_BLOCKS + 1);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);

        // Test triggering 100 blocks after cooldown (block 22705)
        vm.roll(22705); // 15405 + 7200 + 100
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);
        console.log("Trigger succeeded 100 blocks after cooldown: block", block.number);
    }

    // ============================================================================
    // Test 3: Trigger Anytime After Cooldown
    // ============================================================================

    function test_CanTriggerLongAfterCooldown() public {
        console.log("\n=== Test: Can Trigger Long After Cooldown Expires ===");

        // First trigger
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);
        uint256 firstBlock = block.number;

        // Resolve first round
        vm.roll(block.number + SUBMISSION_WINDOW_BLOCKS + 1);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);

        // Trigger 1000 blocks after cooldown expires (no upper limit)
        vm.roll(firstBlock + BLOCKS_PER_DAY + 1000);

        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        console.log("Successfully triggered 1000 blocks after cooldown at block:", block.number);
    }

    function test_CannotTriggerBeforeCooldown() public {
        console.log("\n=== Test: Cannot Trigger Before Cooldown Expires ===");

        // First trigger at block 1000
        vm.roll(1000);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // Resolve first round
        vm.roll(1000 + SUBMISSION_WINDOW_BLOCKS + 1);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);

        // Try to trigger too early (before 7200 blocks)
        vm.roll(5000);
        vm.prank(groupCreator);
        vm.expectRevert(ShowUpStaking.TooEarlyToTrigger.selector);
        staking.triggerNotification(groupId);

        console.log("Correctly reverted when trying to trigger before cooldown");

        // But can trigger at or after cooldown (block 8200+)
        vm.roll(8200);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        console.log("Successfully triggered at block:", block.number);
    }

    // ============================================================================
    // Test 4: Submission Window
    // ============================================================================

    function test_SubmissionWindow_UsesBlockNumbers() public {
        console.log("\n=== Test: Submission Window Based on Blocks ===");

        // Trigger at block 1000
        vm.roll(1000);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        (, , uint256 notifBlock, uint256 deadlineBlock, ) = staking.activeGroupRounds(groupId);

        assertEq(notifBlock, 1000, "Should record notification block");
        assertEq(deadlineBlock, 1000 + SUBMISSION_WINDOW_BLOCKS, "Deadline should be +10 blocks");

        console.log("Notification block:", notifBlock);
        console.log("Deadline block:", deadlineBlock);
    }

    function test_SubmissionWindow_CanSubmitWithinBlocks() public {
        console.log("\n=== Test: Can Submit Within 10 Blocks ===");

        vm.roll(1000);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // Try submitting at different blocks
        vm.roll(1005); // 5 blocks later
        vm.prank(user1);
        staking.submitPost(groupId, keccak256("user1_post"));

        vm.roll(1010); // 10 blocks later (last valid block)
        vm.prank(user2);
        staking.submitPost(groupId, keccak256("user2_post"));

        console.log("Both submissions succeeded");
    }

    function test_SubmissionWindow_CannotSubmitAfter10Blocks() public {
        console.log("\n=== Test: Cannot Submit After 10 Blocks ===");

        vm.roll(1000);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // Try submitting after deadline (block 1011)
        vm.roll(1011);
        vm.prank(user1);
        vm.expectRevert(ShowUpStaking.SubmissionWindowClosed.selector);
        staking.submitPost(groupId, keccak256("user1_post"));

        console.log("Correctly prevented submission after block:", block.number);
    }

    // ============================================================================
    // Test 5: Helper Functions
    // ============================================================================

    function test_GetBlocksRemaining_ReturnsCorrectValue() public {
        vm.roll(1000);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // At block 1000, deadline is 1010
        vm.roll(1003);
        uint256 remaining = staking.getBlocksRemaining(groupId);
        assertEq(remaining, 7, "Should have 7 blocks remaining");

        vm.roll(1010);
        remaining = staking.getBlocksRemaining(groupId);
        assertEq(remaining, 0, "Should have 0 blocks remaining at deadline");
    }

    function test_CanTriggerNotification_FirstTime() public {
        (bool canTrigger, uint256 blocksUntilNext) = staking.canTriggerNotification(groupId);

        assertTrue(canTrigger, "Should be able to trigger first time");
        assertEq(blocksUntilNext, 0, "No wait time for first trigger");
    }

    function test_CanTriggerNotification_AfterCooldown() public {
        // First trigger
        vm.roll(1000);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // Resolve round
        vm.roll(1015);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);

        // Check after cooldown passes (block 8200)
        vm.roll(8200);
        (bool canTrigger, uint256 blocksUntilNext) = staking.canTriggerNotification(groupId);

        assertTrue(canTrigger, "Should be able to trigger");
        assertEq(blocksUntilNext, 0, "No wait when cooldown passed");
    }

    function test_CanTriggerNotification_TooEarly() public {
        // First trigger
        vm.roll(1000);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // Resolve round
        vm.roll(1015);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);

        // Check too early (block 5000, need to wait until 8200)
        vm.roll(5000);
        (bool canTrigger, uint256 blocksUntilNext) = staking.canTriggerNotification(groupId);

        assertFalse(canTrigger, "Should not be able to trigger yet");
        assertEq(blocksUntilNext, 3200, "Should wait 3200 more blocks");
    }

    function test_CanTriggerNotification_LongAfterCooldown() public {
        // First trigger
        vm.roll(1000);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // Resolve round
        vm.roll(1015);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);

        // Long after cooldown (at block 8220, cooldown was at 8200)
        vm.roll(8220);
        (bool canTrigger, uint256 blocksUntilNext) = staking.canTriggerNotification(groupId);

        assertTrue(canTrigger, "Should still be able to trigger anytime after cooldown");
        assertEq(blocksUntilNext, 0, "No wait needed - cooldown already passed");
    }

    // ============================================================================
    // Test 6: Full Multi-Day Cycle
    // ============================================================================

    function test_FullCycle_ThreeDaysOfNotifications() public {
        console.log("\n=== Test: Full 3-Day Notification Cycle ===\n");

        // Day 1: First trigger at block 1000
        console.log("Day 1: Block 1000");
        vm.roll(1000);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // Users submit
        vm.roll(1005);
        vm.prank(user1);
        staking.submitPost(groupId, keccak256("day1_user1"));
        vm.prank(user2);
        staking.submitPost(groupId, keccak256("day1_user2"));

        // Resolve
        vm.roll(1015);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);
        console.log("  Round 1 resolved\n");

        // User3 was slashed, needs to top up
        vm.prank(user3);
        staking.stakeForGroup{value: 0.003 ether}(groupId); // Top up to minimum

        // Day 2: Trigger at block 8205 (within window 8200-8210)
        console.log("Day 2: Block 8205");
        vm.roll(8205);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // Users submit
        vm.prank(user1);
        staking.submitPost(groupId, keccak256("day2_user1"));
        vm.prank(user3);
        staking.submitPost(groupId, keccak256("day2_user3"));

        // Resolve
        vm.roll(8220);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);
        console.log("  Round 2 resolved\n");

        // User2 was slashed, needs to top up
        vm.prank(user2);
        staking.stakeForGroup{value: 0.003 ether}(groupId); // Top up to minimum

        // Day 3: Trigger at block 15407 (within window 15405-15415)
        console.log("Day 3: Block 15407");
        vm.roll(15407);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // All users submit
        vm.prank(user1);
        staking.submitPost(groupId, keccak256("day3_user1"));
        vm.prank(user2);
        staking.submitPost(groupId, keccak256("day3_user2"));
        vm.prank(user3);
        staking.submitPost(groupId, keccak256("day3_user3"));

        // Resolve
        vm.roll(15420);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);
        console.log("  Round 3 resolved\n");

        // Verify 3 rounds completed
        assertEq(staking.groupRoundCounter(groupId), 3, "Should have 3 rounds");
        console.log("=== 3-Day Cycle Complete ===");
    }

    // ============================================================================
    // Test 7: Edge Cases
    // ============================================================================

    function test_CannotTriggerWhileRoundActive() public {
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // Try to trigger again immediately
        vm.prank(groupCreator);
        vm.expectRevert(ShowUpStaking.RoundAlreadyActive.selector);
        staking.triggerNotification(groupId);
    }

    function test_MultipleGroups_IndependentTimers() public {
        // Create second group
        vm.prank(groupCreator);
        uint256 groupId2 = staking.createGroup("Group 2");

        // Trigger group 1 at block 1000
        vm.roll(1000);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // Trigger group 2 at block 2000
        vm.roll(2000);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId2);

        // Verify different lastTriggerBlocks
        assertEq(staking.lastTriggerBlock(groupId), 1000);
        assertEq(staking.lastTriggerBlock(groupId2), 2000);

        console.log("Multiple groups have independent timers");
    }

    // ============================================================================
    // Test 8: Slashing with Block-Based Timing
    // ============================================================================

    function test_Slashing_LateSubmissionAfterBlocks() public {
        console.log("\n=== Test: Slashing for Late Submission ===");

        vm.roll(1000);
        vm.prank(groupCreator);
        staking.triggerNotification(groupId);

        // User1 submits on time
        vm.roll(1005);
        vm.prank(user1);
        staking.submitPost(groupId, keccak256("user1_post"));

        // User2 and user3 miss deadline (don't submit)

        // Resolve after window closes
        vm.roll(1015);
        vm.prank(groupCreator);
        staking.resolveRound(groupId);

        // Check stakes - user2 and user3 should be slashed
        (uint256 user1Stake, bool user1Active) = staking.getGroupStake(groupId, user1);
        (uint256 user2Stake, bool user2Active) = staking.getGroupStake(groupId, user2);

        console.log("User1 stake (submitted):", user1Stake);
        console.log("User2 stake (missed):", user2Stake);

        assertTrue(user1Stake > STAKE_AMOUNT, "User1 should have gained rewards");
        assertTrue(user2Stake < STAKE_AMOUNT, "User2 should be slashed");
    }
}
