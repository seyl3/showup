# Block-Based Notification System

## Overview

The ShowUp app now uses a **fully on-chain, oracle-free notification system** based on block numbers instead of timestamps. This eliminates the need for Chainlink oracles while maintaining the "random daily notification" experience.

## How It Works

### The Core Concept

Instead of triggering notifications at random times using an oracle, the system creates a **10-block window** that opens every **7200 blocks** (~24 hours). Anyone can trigger the notification within this window, creating natural randomness without external dependencies.

```
Day 1: Blocks 1000-1010 → Notification can be triggered
       ↓ (7200 blocks pass)
Day 2: Blocks 8200-8210 → Notification window opens again
       ↓ (7200 blocks pass)
Day 3: Blocks 15400-15410 → Next window opens
```

### Block Timing Constants

```solidity
BLOCKS_PER_DAY = 7200              // ~24 hours on Sepolia (12 sec/block)
NOTIFICATION_WINDOW_BLOCKS = 10     // ~2 minutes to trigger notification
SUBMISSION_WINDOW_BLOCKS = 10       // ~2 minutes to submit post
```

**Network-Specific Timing:**
- **Sepolia**: 12 sec/block → 7200 blocks = 24 hours
- **Base**: ~2 sec/block → Adjust to 43,200 blocks for 24 hours
- **Ethereum Mainnet**: ~12 sec/block → 7200 blocks = 24 hours

## Key Smart Contract Variables

### Public State Variables

```solidity
// Track when each group's last notification was triggered
mapping(uint256 => uint256) public lastTriggerBlock; // groupId => blockNumber

// Current round information
struct GroupRound {
    uint256 roundNumber;
    uint256 notificationTime;        // Timestamp (for logs)
    uint256 notificationBlock;       // Block when triggered
    uint256 submissionDeadlineBlock; // Block deadline for submissions
    bool isActive;
    address[] notifiedMembers;
    address[] participants;
    address[] submitters;
}
```

### Helper Functions for Frontend

```solidity
/**
 * Check if a notification can be triggered for a group
 * Returns (canTrigger, blocksUntilNext, inWindow)
 */
function canTriggerNotification(uint256 groupId)
    external
    view
    returns (
        bool canTrigger,
        uint256 blocksUntilNext,
        bool inWindow
    );

/**
 * Get blocks remaining until submission deadline
 */
function getBlocksUntilDeadline(uint256 groupId)
    external
    view
    returns (uint256 blocksRemaining);

/**
 * Get last trigger block for a group
 */
function lastTriggerBlock(uint256 groupId)
    external
    view
    returns (uint256);
```

## Frontend Integration

### What the Frontend Needs to Display

#### 1. Notification Status Widget

```typescript
interface NotificationStatus {
  canTrigger: boolean;           // Can notification be triggered now?
  blocksUntilNext: number;       // Blocks to wait until next window
  inWindow: boolean;             // Are we in the notification window?
  windowStartBlock: number;      // When window opens
  windowEndBlock: number;        // When window closes
  currentBlock: number;          // Current blockchain block
}
```

#### 2. Submission Deadline Display

```typescript
interface SubmissionDeadline {
  deadlineBlock: number;         // Block number deadline
  blocksRemaining: number;       // Blocks left to submit
  timeRemaining: string;         // Estimated time (blocks * 12 sec)
  hasExpired: boolean;           // Is deadline past?
}
```

### Example UI States

#### State 1: Waiting for Window (Not Ready)
```
┌─────────────────────────────────────┐
│  Next Notification Window           │
│  Opens in: 3,456 blocks             │
│  (~11.5 hours)                      │
│                                     │
│  Window: Blocks 15400-15410         │
│  [▓▓▓▓▓░░░░░░░░░░░] 48%            │
└─────────────────────────────────────┘
```

#### State 2: Window Open (Can Trigger)
```
┌─────────────────────────────────────┐
│  ⚡ Notification Ready!              │
│  Trigger within: 7 blocks           │
│  (~84 seconds)                      │
│                                     │
│  [Trigger Random Notification]      │
└─────────────────────────────────────┘
```

#### State 3: Round Active (Submission Window)
```
┌─────────────────────────────────────┐
│  📸 Submit Your Post!                │
│  Deadline: Block 15,407             │
│  Remaining: 5 blocks (~60 sec)      │
│                                     │
│  [▓▓▓▓▓░░░░░] 50%                  │
│  [Submit Post]                      │
└─────────────────────────────────────┘
```

#### State 4: Window Missed
```
┌─────────────────────────────────────┐
│  ⏰ Missed Window!                   │
│  Next window in: 7,195 blocks       │
│  (~24 hours)                        │
│                                     │
│  Window: Blocks 22600-22610         │
└─────────────────────────────────────┘
```

## Frontend Code Examples

### 1. Fetching Notification Status

```typescript
import { useScaffoldReadContract, useBlockNumber } from "~~/hooks/scaffold-eth";

export function useNotificationStatus(groupId: bigint) {
  const { data: blockNumber } = useBlockNumber({ watch: true });

  const { data: notificationData } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "canTriggerNotification",
    args: [groupId],
    watch: true,
  });

  const { data: lastTrigger } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "lastTriggerBlock",
    args: [groupId],
  });

  if (!notificationData || !blockNumber) return null;

  const [canTrigger, blocksUntilNext, inWindow] = notificationData;

  return {
    canTrigger,
    blocksUntilNext: Number(blocksUntilNext),
    inWindow,
    currentBlock: Number(blockNumber),
    windowStartBlock: Number(lastTrigger) + 7200,
    windowEndBlock: Number(lastTrigger) + 7200 + 10,
  };
}
```

### 2. Trigger Notification Component

```typescript
"use client";

import { useScaffoldWriteContract } from "~~/hooks/scaffold-eth";
import { useNotificationStatus } from "~~/hooks/useNotificationStatus";

export function NotificationTrigger({ groupId }: { groupId: bigint }) {
  const status = useNotificationStatus(groupId);
  const { writeContractAsync } = useScaffoldWriteContract("ShowUpStaking");

  const handleTrigger = async () => {
    try {
      await writeContractAsync({
        functionName: "triggerNotification",
        args: [groupId],
      });
    } catch (error) {
      console.error("Failed to trigger:", error);
    }
  };

  if (!status) return <div>Loading...</div>;

  // Show countdown when waiting
  if (!status.inWindow) {
    const estimatedTime = formatBlocksToTime(status.blocksUntilNext);
    return (
      <div className="card bg-base-200">
        <div className="card-body">
          <h3>Next Window Opens In:</h3>
          <div className="text-3xl font-bold">{status.blocksUntilNext} blocks</div>
          <div className="text-sm opacity-70">{estimatedTime}</div>
          <progress
            className="progress progress-primary"
            value={7200 - status.blocksUntilNext}
            max={7200}
          />
        </div>
      </div>
    );
  }

  // Show trigger button when in window
  if (status.canTrigger) {
    const blocksLeft = status.windowEndBlock - status.currentBlock;
    return (
      <div className="card bg-success text-success-content">
        <div className="card-body">
          <h3 className="card-title">Notification Ready!</h3>
          <p>Trigger within {blocksLeft} blocks</p>
          <button
            className="btn btn-primary"
            onClick={handleTrigger}
          >
            Trigger Random Notification
          </button>
        </div>
      </div>
    );
  }

  return null;
}
```

### 3. Submission Countdown Component

```typescript
export function SubmissionCountdown({ groupId }: { groupId: bigint }) {
  const { data: roundInfo } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getGroupRoundInfo",
    args: [groupId],
  });

  const { data: blockNumber } = useBlockNumber({ watch: true });

  if (!roundInfo || !blockNumber) return null;

  const [, , , deadlineBlock, isActive] = roundInfo;

  if (!isActive) return null;

  const blocksRemaining = Number(deadlineBlock) - Number(blockNumber);
  const timeRemaining = formatBlocksToTime(blocksRemaining);
  const hasExpired = blocksRemaining <= 0;

  if (hasExpired) {
    return <div className="alert alert-error">Submission window closed!</div>;
  }

  return (
    <div className="alert alert-warning">
      <div>
        <h4>Submit your post!</h4>
        <p>Deadline: Block {deadlineBlock.toString()}</p>
        <p>Remaining: {blocksRemaining} blocks ({timeRemaining})</p>
        <progress
          className="progress progress-warning"
          value={10 - blocksRemaining}
          max={10}
        />
      </div>
    </div>
  );
}
```

### 4. Utility Functions

```typescript
/**
 * Convert blocks to human-readable time
 * Assumes 12 sec/block (Sepolia timing)
 */
export function formatBlocksToTime(blocks: number): string {
  const seconds = blocks * 12;

  if (seconds < 60) return `${seconds} seconds`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours`;

  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  return `${days}d ${hours}h`;
}

/**
 * Get progress percentage for window countdown
 */
export function getWindowProgress(blocksUntilNext: number): number {
  const BLOCKS_PER_DAY = 7200;
  return ((BLOCKS_PER_DAY - blocksUntilNext) / BLOCKS_PER_DAY) * 100;
}
```

## Dual Mode: Manual vs Block-Based

### Frontend Toggle Component

```typescript
"use client";

import { useState } from "react";

export function NotificationModeSelector({ groupId }: { groupId: bigint }) {
  const [mode, setMode] = useState<"manual" | "automatic">("automatic");

  return (
    <div className="card bg-base-200">
      <div className="card-body">
        <div className="form-control">
          <label className="label cursor-pointer">
            <span className="label-text">Manual Triggering</span>
            <input
              type="radio"
              name="mode"
              className="radio"
              checked={mode === "manual"}
              onChange={() => setMode("manual")}
            />
          </label>
          <label className="label cursor-pointer">
            <span className="label-text">Block-Based (Random)</span>
            <input
              type="radio"
              name="mode"
              className="radio"
              checked={mode === "automatic"}
              onChange={() => setMode("automatic")}
            />
          </label>
        </div>

        {mode === "manual" ? (
          <ManualTrigger groupId={groupId} />
        ) : (
          <NotificationTrigger groupId={groupId} />
        )}
      </div>
    </div>
  );
}

function ManualTrigger({ groupId }: { groupId: bigint }) {
  const { writeContractAsync } = useScaffoldWriteContract("ShowUpStaking");

  const handleManualTrigger = async () => {
    // First trigger can always happen
    // Subsequent triggers must wait 7200 blocks
    try {
      await writeContractAsync({
        functionName: "triggerNotification",
        args: [groupId],
      });
    } catch (error) {
      // Handle TooEarlyToTrigger or NotificationWindowClosed errors
      console.error("Cannot trigger:", error);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm opacity-70">
        Trigger notification anytime (must wait 24h between triggers)
      </p>
      <button className="btn btn-primary" onClick={handleManualTrigger}>
        Trigger Now
      </button>
    </div>
  );
}
```

## Backend/Automation Considerations

### Option 1: Frontend Auto-Trigger (Recommended for MVP)

Users with the app open will trigger notifications when the window opens:

```typescript
export function AutoTrigger({ groupId }: { groupId: bigint }) {
  const status = useNotificationStatus(groupId);
  const { writeContractAsync } = useScaffoldWriteContract("ShowUpStaking");
  const [hasTriggered, setHasTriggered] = useState(false);

  useEffect(() => {
    if (status?.canTrigger && !hasTriggered) {
      // Randomly delay 0-10 blocks to add randomness
      const randomDelay = Math.floor(Math.random() * 10);

      setTimeout(async () => {
        try {
          await writeContractAsync({
            functionName: "triggerNotification",
            args: [groupId],
          });
          setHasTriggered(true);
        } catch (error) {
          // Someone else triggered first - that's ok!
          console.log("Already triggered by another user");
        }
      }, randomDelay * 12000); // randomDelay * 12 seconds
    }
  }, [status?.canTrigger, hasTriggered]);

  return null; // Background component
}
```

### Option 2: Backend Automation Service

Create a simple Node.js service to trigger notifications:

```typescript
import { createPublicClient, createWalletClient } from "viem";
import { sepolia } from "viem/chains";

const client = createPublicClient({
  chain: sepolia,
  transport: http(),
});

async function checkAndTrigger(groupId: bigint) {
  const [canTrigger] = await client.readContract({
    address: SHOWUP_STAKING_ADDRESS,
    abi: ShowUpStakingABI,
    functionName: "canTriggerNotification",
    args: [groupId],
  });

  if (canTrigger) {
    // Trigger within random block in the 10-block window
    const randomBlock = Math.floor(Math.random() * 10);
    await sleep(randomBlock * 12000);

    await walletClient.writeContract({
      address: SHOWUP_STAKING_ADDRESS,
      abi: ShowUpStakingABI,
      functionName: "triggerNotification",
      args: [groupId],
    });
  }
}

// Check every block
client.watchBlockNumber({
  onBlockNumber: () => {
    // Check all active groups
    activeGroups.forEach(groupId => checkAndTrigger(groupId));
  },
});
```

## Migration from Oracle System

### Removed Dependencies
- ❌ Chainlink VRF (randomness)
- ❌ Chainlink Automation (scheduled triggers)
- ❌ LINK token funding
- ❌ Oracle coordinator contracts

### Added Benefits
- ✅ Fully on-chain (no external dependencies)
- ✅ Works on any EVM chain
- ✅ No subscription costs
- ✅ Deterministic and testable
- ✅ Natural randomness from user behavior

### Breaking Changes
- `triggerNotification()` now has timing constraints
- New revert errors: `TooEarlyToTrigger()`, `NotificationWindowClosed()`
- Must wait 7200 blocks between triggers (except first trigger)
- 10-block window to trigger notifications

## Testing

### Local Testing with Anvil

```bash
# Start local node
anvil

# Deploy contracts
forge script script/Deploy.s.sol --rpc-url http://localhost:8545 --broadcast

# Manually advance blocks in Anvil
cast rpc evm_mine  # Mine 1 block
cast rpc anvil_mine 7200  # Mine 7200 blocks instantly
```

### Test Scenarios

```typescript
// Scenario 1: First trigger (should always work)
await triggerNotification(groupId);

// Scenario 2: Try to trigger too early (should fail)
await advanceBlocks(100);
await triggerNotification(groupId); // Reverts: TooEarlyToTrigger

// Scenario 3: Trigger in window (should work)
await advanceBlocks(7200);
await triggerNotification(groupId); // Success!

// Scenario 4: Miss window (should fail)
await advanceBlocks(7220);
await triggerNotification(groupId); // Reverts: NotificationWindowClosed

// Scenario 5: Wait for next window
await advanceBlocks(7200);
await triggerNotification(groupId); // Success!
```

## Production Deployment Checklist

- [ ] Update `BLOCKS_PER_DAY` for target network
- [ ] Deploy new ShowUpStaking contract
- [ ] Update frontend to show block-based UI
- [ ] Test notification windows on testnet
- [ ] Set up backend automation service (optional)
- [ ] Monitor first 24-hour cycle
- [ ] Update documentation and user guides

## Network-Specific Configuration

### Sepolia (Current)
```solidity
BLOCKS_PER_DAY = 7200;  // 12 sec/block
```

### Base Mainnet
```solidity
BLOCKS_PER_DAY = 43200; // 2 sec/block
```

### Ethereum Mainnet
```solidity
BLOCKS_PER_DAY = 7200;  // 12 sec/block
```

## FAQ

**Q: What happens if no one triggers in the 10-block window?**
A: The round is skipped. The next window opens 7200 blocks later from the LAST successful trigger.

**Q: Can group creators trigger anytime?**
A: No. After the first trigger, everyone (including creators) must wait for the notification window.

**Q: How is this "random" without an oracle?**
A: The randomness comes from which user triggers and at which block within the 10-block window. Users have ~2 minutes to trigger, creating natural unpredictability.

**Q: What if the network has variable block times?**
A: The system uses block numbers, not timestamps, so it's resilient to block time variation. Adjust `BLOCKS_PER_DAY` for your network's average.

**Q: Can I test this on local Anvil?**
A: Yes! Use `cast rpc anvil_mine <blocks>` to advance blocks instantly during testing.

---

**Built for ShowUp @ Rome Blockchain Hackathon 2025** 🚀
**No oracles. No subscriptions. Pure on-chain randomness.**
