# 🔗 Chainlink Oracle Integration Guide

## Overview

This guide explains how to integrate **Chainlink VRF** (for random notification times) and **Chainlink Automation** (for automatic triggering) into your ShowUp staking contract.

---

## 🎯 What This Achieves

### Before (Current System)
```
Group Creator manually triggers notification
        ↓
Everyone has 2 minutes to post
        ↓
Group Creator manually resolves round
```

**Problems:**
- ❌ Group creator can choose when to trigger (predictable)
- ❌ Requires manual intervention
- ❌ Users might game the system by knowing creator's schedule

### After (With Chainlink)
```
Group Creator requests random notification time
        ↓
Chainlink VRF generates provably random time (e.g., "trigger in 8.5 hours")
        ↓
Chainlink Automation automatically triggers notification at that exact time
        ↓
Everyone has 2 minutes to post (countdown starts)
        ↓
Chainlink Automation can auto-resolve round after 2 minutes
```

**Benefits:**
- ✅ **Unpredictable**: No one knows when notification will come
- ✅ **Automatic**: No manual triggering needed
- ✅ **Tamper-proof**: Randomness is verifiable on-chain
- ✅ **Decentralized**: No central authority

---

## 🏗️ Architecture

### Component 1: Chainlink VRF (Verifiable Random Function)

**Purpose:** Generate cryptographically secure random numbers

**How it works:**
```solidity
1. Group creator calls: scheduleRandomNotification(groupId)
2. Contract requests randomness from Chainlink VRF
3. VRF Coordinator generates random number off-chain
4. VRF Coordinator calls back: fulfillRandomWords(requestId, [randomNumber])
5. Contract calculates: scheduledTime = now + (randomNumber % timeWindow)
```

**Example:**
```
Current time: 10:00 AM
Random number: 29,847,293,847,293
Time window: 8-14 hours (6 hour range)

Calculation:
delay = 8 hours + (29847293847293 % 6 hours)
delay = 8 hours + 3.2 hours
delay = 11.2 hours

Scheduled time: 10:00 AM + 11.2 hours = 9:12 PM
```

### Component 2: Chainlink Automation (Keepers)

**Purpose:** Automatically execute functions when conditions are met

**How it works:**
```solidity
1. Automation nodes constantly call: checkUpkeep()
   - Contract checks: "Is it time to trigger any notifications?"
   - Returns: (true, groupId) if a notification is ready

2. If checkUpkeep returns true:
   - Automation node calls: performUpkeep(groupId)
   - Contract triggers the notification
   - Countdown timer starts for all users
```

**Example flow:**
```
9:10 PM - checkUpkeep() → (false, "") - Not time yet
9:11 PM - checkUpkeep() → (false, "") - Still not time
9:12 PM - checkUpkeep() → (true, groupId=1) - TIME!
9:12 PM - performUpkeep(1) → Notification triggered!
9:12 PM - 2-minute countdown starts
9:14 PM - Window closes
```

---

## 📦 Smart Contract Changes

### New State Variables

```solidity
// Chainlink VRF configuration
VRFCoordinatorV2Interface public immutable vrfCoordinator;
uint64 public subscriptionId;
bytes32 public keyHash;

// Notification scheduling per group
struct NotificationSchedule {
    bool isScheduled;        // Has randomness been requested?
    uint256 scheduledTime;   // When should notification trigger?
    uint256 randomness;      // The random number (for verification)
    bool hasTriggered;       // Has it been triggered yet?
}
mapping(uint256 => NotificationSchedule) public groupSchedules;

// Time window for random notifications (e.g., between 8am-10pm)
uint256 public minNotificationDelay = 8 hours;
uint256 public maxNotificationDelay = 14 hours;
```

### New Functions

#### 1. Schedule Random Notification
```solidity
function scheduleRandomNotification(uint256 groupId) external
```
- **Who can call:** Group creator only
- **What it does:** Requests random time from Chainlink VRF
- **Cost:** Requires LINK tokens (paid from your VRF subscription)

#### 2. VRF Callback (Automatic)
```solidity
function fulfillRandomWords(uint256 requestId, uint256[] memory randomWords) internal
```
- **Who calls:** Chainlink VRF Coordinator automatically
- **What it does:** Receives random number and calculates scheduled time
- **Example output:** "Notification scheduled for 9:12 PM"

#### 3. Check if Upkeep Needed (Automation)
```solidity
function checkUpkeep(bytes calldata) external view returns (bool, bytes memory)
```
- **Who calls:** Chainlink Automation nodes (constantly, every block)
- **What it does:** Checks if any group's scheduled time has arrived
- **Returns:** `(true, groupId)` if notification should trigger

#### 4. Perform Upkeep (Automation)
```solidity
function performUpkeep(bytes calldata performData) external
```
- **Who calls:** Chainlink Automation nodes (when checkUpkeep returns true)
- **What it does:** Triggers the notification and starts 2-minute countdown

---

## 🚀 Setup Instructions

### Step 1: Get Chainlink VRF Subscription

1. **Go to VRF Subscription Manager**
   - Base Sepolia: https://vrf.chain.link/base-sepolia
   - Create a new subscription
   - Note your `subscriptionId`

2. **Fund with LINK tokens**
   - Get testnet LINK from: https://faucets.chain.link/
   - Add LINK to your subscription (minimum 2 LINK recommended)

3. **Add your contract as consumer**
   - After deploying, add contract address to subscription

### Step 2: Get Chainlink Automation (Keepers)

1. **Go to Automation Dashboard**
   - Base Sepolia: https://automation.chain.link/base-sepolia
   - Click "Register New Upkeep"

2. **Choose "Custom Logic"**
   - Enter your contract address
   - Set upkeep name: "ShowUp Notification Trigger"
   - Fund with LINK (minimum 1 LINK)

3. **Configure**
   - Gas limit: 500,000
   - Check frequency: Every block (for fastest response)

### Step 3: Get Network Configuration

**Base Sepolia Testnet:**
```solidity
VRF Coordinator: 0x5C210eF41CD1a72de73bF76eC39637bB0d3d7BEE
Key Hash (150 gwei): 0xc799bd1e3bd4d1a41cd4968997a4e03dfd2a3c7c04b695881138580163f42887
```

**Base Mainnet:**
```solidity
VRF Coordinator: 0xd5D517aBE5cF79B7e95eC98dB0f0277788aFF634
Key Hash (200 gwei): 0x8077df514608a09f83e4e8d300645594e5d7234665448ba83f51a50f842bd3d9
```

---

## 🧪 Testing Flow

### Test Scenario: Daily Random Notifications

```javascript
// 1. Create a group
await stakingContract.createGroup("Test Group");

// 2. Members join and stake
await stakingContract.joinGroup(1);
await stakingContract.stakeForGroup(1, { value: ethers.parseEther("0.01") });

// 3. Group creator schedules random notification
await stakingContract.scheduleRandomNotification(1);
// → Emits: RandomnessRequested(groupId=1, requestId=12345)

// 4. Wait for VRF callback (usually 1-2 blocks)
// → Emits: NotificationScheduled(groupId=1, scheduledTime=1234567890, randomness=...)

// 5. Check scheduled time
const schedule = await stakingContract.getNotificationSchedule(1);
console.log("Notification will trigger at:", new Date(schedule.scheduledTime * 1000));

// 6. Wait for Chainlink Automation to trigger
// (Happens automatically when block.timestamp >= scheduledTime)
// → Emits: AutomationTriggered(groupId=1, timestamp=...)
// → Emits: NotificationTriggered(groupId=1, roundNumber=1, ...)

// 7. Users submit posts within 2-minute window
await stakingContract.submitPost(1, contentHash);

// 8. Window closes automatically
// (Could also use Automation to auto-resolve rounds)
```

---

## 💰 Cost Analysis

### VRF Costs (Per Random Request)
- **Base Sepolia Testnet:** ~0.1 LINK (~$0.10 USD)
- **Base Mainnet:** ~0.25 LINK (~$2.50 USD)

### Automation Costs (Per Trigger)
- **Base Sepolia Testnet:** ~0.001 LINK per trigger
- **Base Mainnet:** ~0.01 LINK per trigger

### Example: Daily Notifications for 1 Month
```
VRF: 30 requests × $2.50 = $75/month
Automation: 30 triggers × $0.10 = $3/month
Total: ~$78/month per group
```

**Optimization ideas:**
- Use single VRF request for all groups (batch scheduling)
- Only trigger on specific days (e.g., Mon-Fri)
- Community pool funds LINK costs

---

## 🔒 Security Considerations

### Why VRF is Secure

✅ **Cryptographically provable randomness**
- VRF uses public/private key cryptography
- Anyone can verify the random number was generated correctly
- Impossible to manipulate or predict

✅ **On-chain verification**
```solidity
// The randomness value is stored on-chain
groupSchedules[groupId].randomness = randomWords[0];

// Anyone can verify it was used correctly
scheduledTime = now + (randomness % timeWindow);
```

✅ **No oracle manipulation**
- Chainlink nodes can't see or predict the random number
- VRF Coordinator generates randomness off-chain
- Result is verified on-chain before callback

### Why Automation is Secure

✅ **Decentralized node network**
- Multiple Chainlink nodes compete to trigger
- No single point of failure
- Nodes are economically incentivized to be reliable

✅ **Your contract controls logic**
```solidity
function performUpkeep(bytes calldata performData) external {
    // Only trigger if conditions are met
    if (block.timestamp < scheduledTime) revert TooEarlyToTrigger();
    if (hasTriggered) revert AlreadyTriggered();

    // Your contract decides what happens
    _triggerNotification(groupId);
}
```

✅ **Tamper-proof timing**
- Uses `block.timestamp` (blockchain time)
- No one can manipulate when triggers happen

---

## 🎨 Frontend Integration

### Show Scheduled Time

```typescript
// Read scheduled notification time
const { data: schedule } = useScaffoldReadContract({
  contractName: "ShowUpStaking",
  functionName: "getNotificationSchedule",
  args: [groupId],
});

// Display countdown until notification
{schedule?.isScheduled && !schedule.hasTriggered && (
  <div className="bg-yellow-100 border-2 border-yellow-500 p-4">
    <h3>🔔 Notification Scheduled</h3>
    <CountdownTimer
      targetTime={schedule.scheduledTime}
      label="ShowUp notification in:"
    />
  </div>
)}
```

### Request Random Time Button

```typescript
const { writeContractAsync: scheduleNotification } = useHardcodedWriteContract({
  contractName: "ShowUpStaking"
});

const handleScheduleRandom = async () => {
  await scheduleNotification({
    functionName: "scheduleRandomNotification",
    args: [groupId],
  });
};

<button onClick={handleScheduleRandom}>
  🎲 Schedule Random Notification
</button>
```

---

## 🎯 Hackathon Demo Flow

### Perfect Demo Scenario

```
1. "First, I'll create a group and stake 0.01 ETH"
   → Create group, stake tokens

2. "Now I'll request a random notification time using Chainlink VRF"
   → Click "Schedule Random Notification"
   → Show: "Requesting randomness from Chainlink..."

3. "Chainlink VRF has generated a random time!"
   → Show scheduled time: "Notification in 8.5 hours"
   → (For demo, reduce min/max delays to 1-5 minutes)

4. "Chainlink Automation will automatically trigger at that time"
   → Wait a few minutes (or fast-forward blockchain time in demo)
   → Show: "🔔 Notification triggered!"

5. "Now the 2-minute countdown starts automatically"
   → Countdown timer: 02:00 → 01:59 → 01:58...
   → "Users must submit their posts now!"

6. "I'll submit my post before time runs out"
   → Submit post at 01:30 remaining
   → ✅ "Submitted on time! You won't be slashed"

7. "Another user didn't submit in time..."
   → Timer hits 00:00
   → ⏰ "TIME'S UP!"
   → Automation resolves round (or manual trigger)
   → Late user gets slashed 30%, reward distributed
```

### Demo Tips

**For hackathon (shortened times):**
```solidity
minNotificationDelay = 1 minutes;
maxNotificationDelay = 5 minutes;
submissionWindow = 30 seconds;
```

**For production:**
```solidity
minNotificationDelay = 8 hours;
maxNotificationDelay = 14 hours;
submissionWindow = 2 minutes;
```

---

## 🚨 Common Issues & Solutions

### Issue 1: VRF Request Fails
**Symptom:** Transaction reverts when calling `scheduleRandomNotification()`

**Solutions:**
- ✅ Check LINK balance in VRF subscription
- ✅ Verify contract is added as consumer
- ✅ Ensure correct `subscriptionId`

### Issue 2: Automation Not Triggering
**Symptom:** `checkUpkeep()` returns false when it should return true

**Solutions:**
- ✅ Verify upkeep is funded with LINK
- ✅ Check upkeep is active in Automation dashboard
- ✅ Ensure `scheduledTime` has passed
- ✅ Confirm no active round already running

### Issue 3: Wrong Network Configuration
**Symptom:** VRF Coordinator address not found

**Solutions:**
- ✅ Use Base Sepolia addresses for testnet
- ✅ Use Base Mainnet addresses for production
- ✅ Get latest addresses from: https://docs.chain.link/vrf/v2/subscription/supported-networks

---

## 📚 Resources

### Chainlink Documentation
- **VRF Guide:** https://docs.chain.link/vrf/v2/introduction
- **Automation Guide:** https://docs.chain.link/chainlink-automation/introduction
- **Base Network:** https://docs.chain.link/resources/link-token-contracts#base

### Testnet Faucets
- **LINK Tokens:** https://faucets.chain.link/
- **Base Sepolia ETH:** https://www.alchemy.com/faucets/base-sepolia

### Dashboards
- **VRF Subscriptions:** https://vrf.chain.link/
- **Automation Upkeeps:** https://automation.chain.link/

---

## 🎉 Summary

### What You're Building

A **fully decentralized, provably fair** notification system where:

1. ✅ Notification times are **unpredictable** (Chainlink VRF)
2. ✅ Notifications trigger **automatically** (Chainlink Automation)
3. ✅ 2-minute countdown is **tamper-proof** (blockchain timestamps)
4. ✅ Everything is **verifiable on-chain**

### For Your Hackathon Pitch

> *"Unlike traditional social apps where timing can be gamed, ShowUp uses **Chainlink VRF** to generate truly random notification times that no one—not even the group creator—can predict. And with **Chainlink Automation**, notifications trigger automatically without any manual intervention. This creates a completely fair, decentralized system where users can't cheat by knowing when the 'ShowUp moment' will happen."*

---

**Ready to integrate? Start with Step 1 above! 🚀**
