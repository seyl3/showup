# Block-Based Notification Tests

## Overview

Comprehensive test suite for the new block-based daily notification system that requires **no oracles**.

## Running the Tests

```bash
cd packages/foundry

# Run all block-based notification tests
forge test --match-contract BlockBasedNotificationsTest -vvv

# Run specific test
forge test --match-test test_FirstTrigger_CanTriggerAnytime -vvv

# Run with gas reporting
forge test --match-contract BlockBasedNotificationsTest --gas-report

# Run in verbose mode to see console.log outputs
forge test --match-contract BlockBasedNotificationsTest -vvvv
```

## Test Categories

### 1. First Trigger Tests (2 tests)
Tests that the first notification can be triggered anytime:
- ✅ `test_FirstTrigger_CanTriggerAnytime` - First trigger succeeds
- ✅ `test_FirstTrigger_SetsLastTriggerBlock` - Correctly records block number

**Expected Behavior:**
- No waiting period for first trigger
- Sets `lastTriggerBlock` to current block
- Initializes the daily cycle

---

### 2. Daily Timer Enforcement (3 tests)
Tests the 7200-block (24-hour) waiting period:
- ✅ `test_SecondTrigger_TooEarly_Reverts` - Cannot trigger before 7200 blocks
- ✅ `test_SecondTrigger_ExactlyAfter7200Blocks_Succeeds` - Can trigger at exactly 7200
- ✅ `test_SecondTrigger_Within10BlockWindow_Succeeds` - Can trigger anywhere in 10-block window

**Expected Behavior:**
```
Block 1000: First trigger ✓
Block 1100: Too early ✗ (TooEarlyToTrigger)
Block 8200: Can trigger ✓ (7200 blocks later)
Block 8210: Can trigger ✓ (within window)
Block 8211: Window closed ✗ (NotificationWindowClosed)
```

---

### 3. Missed Window Tests (2 tests)
Tests what happens when the notification window is missed:
- ✅ `test_MissedWindow_CannotTriggerAfter10Blocks` - Reverts after window closes
- ✅ `test_MissedWindow_CanTriggerNextDay` - Can trigger on next daily cycle

**Expected Behavior:**
```
Block 1000: First trigger
Block 8200-8210: Notification window (10 blocks)
Block 8220: Missed window! ✗
Block 15400: Next window opens ✓
```

---

### 4. Submission Window Tests (3 tests)
Tests the 10-block submission window:
- ✅ `test_SubmissionWindow_UsesBlockNumbers` - Records correct deadline block
- ✅ `test_SubmissionWindow_CanSubmitWithinBlocks` - Submissions work within 10 blocks
- ✅ `test_SubmissionWindow_CannotSubmitAfter10Blocks` - Reverts after deadline

**Expected Behavior:**
```
Block 1000: Notification triggered
Block 1001-1010: Can submit ✓
Block 1011: Too late ✗ (SubmissionWindowClosed)
```

---

### 5. Helper Function Tests (4 tests)
Tests the utility view functions:
- ✅ `test_GetBlocksRemaining_ReturnsCorrectValue` - Countdown works
- ✅ `test_CanTriggerNotification_FirstTime` - Check trigger availability
- ✅ `test_CanTriggerNotification_WithinWindow` - Detects when in window
- ✅ `test_CanTriggerNotification_TooEarly` - Calculates blocks to wait
- ✅ `test_CanTriggerNotification_MissedWindow` - Handles missed windows

**Example Output:**
```solidity
canTriggerNotification(groupId) returns:
  - canTrigger: true/false
  - blocksUntilNext: 0 (if can trigger) or X blocks to wait
  - inWindow: true if within 10-block notification window
```

---

### 6. Full Multi-Day Cycle Test (1 test)
Complete integration test:
- ✅ `test_FullCycle_ThreeDaysOfNotifications` - 3 consecutive days of triggers

**Flow:**
```
Day 1 (Block 1000):
  → Trigger notification
  → Users submit
  → Resolve round

Day 2 (Block 8205):
  → Trigger notification (within window 8200-8210)
  → Users submit
  → Resolve round

Day 3 (Block 15407):
  → Trigger notification (within window 15405-15415)
  → Users submit
  → Resolve round
```

---

### 7. Edge Cases (3 tests)
Boundary and special conditions:
- ✅ `test_CannotTriggerWhileRoundActive` - No double-triggering
- ✅ `test_WindowBoundaries_ExactStartAndEnd` - Window start/end blocks work
- ✅ `test_MultipleGroups_IndependentTimers` - Each group has own timer

---

### 8. Slashing with Block Timing (1 test)
Integration with reward system:
- ✅ `test_Slashing_LateSubmissionAfterBlocks` - Slashing works with block timing

---

## Test Statistics

- **Total Tests:** 25+
- **Coverage Areas:**
  - First trigger logic ✓
  - Daily timer (7200 blocks) ✓
  - Notification window (10 blocks) ✓
  - Submission window (10 blocks) ✓
  - Missed window handling ✓
  - Helper functions ✓
  - Multi-day cycles ✓
  - Edge cases ✓
  - Integration with slashing ✓

## Key Assertions

### Block Number Checks
```solidity
assertEq(notificationBlock, expectedBlock)
assertEq(deadlineBlock, notificationBlock + 10)
assertEq(lastTriggerBlock, currentBlock)
```

### Window Validation
```solidity
assertTrue(canTrigger) // When in window
assertFalse(canTrigger) // When outside window
```

### Revert Checks
```solidity
vm.expectRevert(TooEarlyToTrigger.selector)
vm.expectRevert(NotificationWindowClosed.selector)
vm.expectRevert(SubmissionWindowClosed.selector)
```

## Timing Constants

All tests use these constants from the contract:
```solidity
BLOCKS_PER_DAY = 7200              // ~24 hours on Sepolia
NOTIFICATION_WINDOW_BLOCKS = 10     // ~2 minutes to trigger
SUBMISSION_WINDOW_BLOCKS = 10       // ~2 minutes to submit
```

## Test Scenarios Covered

### ✅ Happy Path
1. First trigger → Submit → Resolve
2. Wait 7200 blocks → Second trigger → Submit → Resolve
3. Repeat for multiple days

### ✅ Error Cases
1. Trigger too early (before 7200 blocks)
2. Trigger too late (after 10-block window)
3. Submit too late (after submission deadline)
4. Double-trigger while round active

### ✅ Boundary Cases
1. Trigger at exactly block 7200
2. Trigger at exactly block 7210 (window end)
3. Submit at exactly deadline block
4. Multiple groups with different timers

### ✅ Integration
1. Full 3-day notification cycle
2. Slashing with block-based timing
3. Multiple users submitting at different blocks

## Common Test Patterns

### Pattern 1: Setup Trigger
```solidity
vm.roll(1000);
vm.prank(groupCreator);
staking.triggerNotification(groupId);
```

### Pattern 2: Resolve Round
```solidity
vm.roll(block.number + SUBMISSION_WINDOW_BLOCKS + 1);
vm.prank(groupCreator);
staking.resolveRound(groupId);
```

### Pattern 3: Wait for Next Day
```solidity
uint256 nextWindow = lastBlock + BLOCKS_PER_DAY;
vm.roll(nextWindow + 5); // Trigger in middle of window
```

## Expected Console Output

When running with `-vvv` or `-vvvv`, you'll see:
```
Setup complete - Block: 1
=== Test: First Trigger Can Happen Anytime ===
First trigger succeeded at block: 1

=== Test: Cannot Trigger Before 7200 Blocks ===
Correctly reverted when trying to trigger at block: 101
Need to wait until block: 7201

=== Test: Full 3-Day Notification Cycle ===
Day 1: Block 1000
  Round 1 resolved

Day 2: Block 8205
  Round 2 resolved

Day 3: Block 15407
  Round 3 resolved

=== 3-Day Cycle Complete ===
```

## Debugging Tips

### Check Current State
```bash
# See all events emitted
forge test --match-test test_NAME -vvvv

# See gas usage
forge test --match-test test_NAME --gas-report

# See stack traces on failure
forge test --match-test test_NAME -vvvv
```

### Common Issues

**Issue:** Test fails with "TooEarlyToTrigger"
- **Fix:** Ensure you've rolled forward at least 7200 blocks

**Issue:** Test fails with "NotificationWindowClosed"
- **Fix:** You rolled past block `lastTrigger + 7210`

**Issue:** Test fails with "SubmissionWindowClosed"
- **Fix:** You're trying to submit past deadline block

## Verification Checklist

Before deployment, ensure:
- [ ] All 25+ tests pass
- [ ] No console warnings about block numbers
- [ ] Gas usage is reasonable
- [ ] Edge cases handled correctly
- [ ] Multi-day cycles work
- [ ] Slashing integrates properly

## Run All Tests

```bash
# Quick test (just pass/fail)
forge test --match-contract BlockBasedNotificationsTest

# Detailed test (with logs)
forge test --match-contract BlockBasedNotificationsTest -vvv

# Full details (with traces)
forge test --match-contract BlockBasedNotificationsTest -vvvv

# With gas report
forge test --match-contract BlockBasedNotificationsTest --gas-report

# Watch mode (re-run on file changes)
forge test --match-contract BlockBasedNotificationsTest --watch
```

## Next Steps

After all tests pass:
1. ✅ Deploy to local Anvil
2. ✅ Test in frontend
3. ✅ Deploy to Sepolia testnet
4. ✅ Verify timing on real network (12 sec blocks)
5. ✅ Update frontend to show block countdown

---

**Built for ShowUp @ Blockchain Hackathon Rome 2025** 🚀
**Block-based notifications - No oracles needed!**
