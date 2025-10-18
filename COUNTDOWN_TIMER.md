# ⏱️ Countdown Timer Implementation

## Overview

The 2-minute countdown timer is now fully implemented and will display to all stakers during an active round.

---

## How It Works

### Contract Side (Blockchain)

**File:** `packages/foundry/contracts/ShowUpStaking.sol`

```solidity
uint256 public submissionWindow = 2 minutes; // Line 44

function triggerNotification(uint256 groupId) {
    // ...
    round.notificationTime = block.timestamp; // Stores when round starts
    round.isActive = true;
    // Deadline = notificationTime + submissionWindow
}
```

**Key Variables:**
- `notificationTime`: Unix timestamp when the round started (in seconds)
- `submissionWindow`: Duration users have to submit (120 seconds = 2 minutes)
- `isActive`: Whether the round is currently active

---

### Frontend Side (React)

**Component:** `components/CountdownTimer.tsx`

```typescript
<CountdownTimer
  notificationTime={groupRoundInfo[1]}  // When round started
  submissionWindow={submissionWindow}    // 120 seconds
  isActive={groupRoundInfo[2]}          // Is round active?
/>
```

**Features:**
1. **Real-time Countdown**: Updates every second
2. **Color-Coded Urgency**:
   - 🟢 **Green** (>1 minute remaining): Calm, plenty of time
   - 🟠 **Orange** (30s-60s remaining): Warning, getting close
   - 🔴 **Red** (<30s remaining): Urgent! Pulsing animation
3. **Progress Bar**: Visual representation of time remaining
4. **Auto-Expiry Detection**: Automatically detects when time runs out

---

## Visual States

### State 1: No Active Round
```
┌────────────────────────────┐
│   No Active Round          │
│   (Gray, inactive)         │
└────────────────────────────┘
```

### State 2: Plenty of Time (>1 min)
```
┌────────────────────────────┐
│  ⏱️ TIME REMAINING          │
│       01:45                │
│  Submit your post now!     │
│  ████████████░░░░          │ (Green)
└────────────────────────────┘
```

### State 3: Getting Close (30-60s)
```
┌────────────────────────────┐
│  ⏱️ TIME REMAINING          │
│       00:42                │
│  ⚠️ Less than a minute!    │
│  ██████░░░░░░░░░░░         │ (Orange)
└────────────────────────────┘
```

### State 4: URGENT (<30s)
```
┌────────────────────────────┐
│  ⏱️ TIME REMAINING          │
│       00:18  (pulsing)     │
│  🚨 HURRY UP!              │
│  ███░░░░░░░░░░░░░░         │ (Red, pulsing)
└────────────────────────────┘
```

### State 5: Time's Up
```
┌────────────────────────────┐
│   ⏰ TIME'S UP!             │
│   Submission window closed │
│   (Red background)         │
└────────────────────────────┘
```

---

## Data Flow

```
Contract (Blockchain)                Frontend (React)
┌────────────────┐                  ┌─────────────────┐
│ triggerNotif() │                  │  useScaffoldRead│
│                │                  │                 │
│ notificationTime◄──────────────────┤ groupRoundInfo[1]│
│ = block.timestamp                 │                 │
│                │                  │                 │
│ submissionWindow◄──────────────────┤ submissionWindow│
│ = 120 seconds  │                  │                 │
│                │                  │                 │
│ isActive = true◄──────────────────┤ groupRoundInfo[2]│
└────────────────┘                  └─────────────────┘
                                              │
                                              ▼
                                    ┌─────────────────┐
                                    │ CountdownTimer  │
                                    │                 │
                                    │ deadline =      │
                                    │ notifTime +     │
                                    │ window          │
                                    │                 │
                                    │ Updates every 1s│
                                    └─────────────────┘
```

---

## Where the Timer Appears

The countdown timer displays in the **Group Inspector** panel when:
1. You've selected a group to inspect
2. That group has an active round (`isActive = true`)
3. The timer shows time remaining until deadline

**Location in UI:**
```
┌─────────────────────────────────┐
│  GROUP INSPECTOR                │
│                                 │
│  ┌───────────────────────────┐  │
│  │ Current Round Status      │  │
│  │                           │  │
│  │ Round Number: 1           │  │
│  │ Round Active: ✓ ACTIVE    │  │
│  │ Notified: 3               │  │
│  │ Participants: 2           │  │
│  │ Submissions: 1            │  │
│  │                           │  │
│  │ ┌─────────────────────┐   │  │
│  │ │  ⏱️ TIME REMAINING   │   │  │  ← TIMER HERE
│  │ │     01:23           │   │  │
│  │ │  Submit your post!  │   │  │
│  │ │  ██████████░░░░     │   │  │
│  │ └─────────────────────┘   │  │
│  │                           │  │
│  │ Your Round Status:        │  │
│  │ ✓ Notified                │  │
│  │ ✓ Participant             │  │
│  │ ○ Submitted               │  │
│  └───────────────────────────┘  │
└─────────────────────────────────┘
```

---

## Technical Implementation Details

### Precision
- Contract stores timestamps in **seconds** (Unix time)
- Frontend converts to **milliseconds** for `Date.now()` comparisons
- Display shows **MM:SS** format

### Updates
- Timer updates **every 1 second** via `setInterval`
- Cleanup happens automatically on component unmount
- Re-calculates if round data changes

### Edge Cases Handled
1. **Component unmount**: Clears interval to prevent memory leaks
2. **Round becomes inactive**: Timer disappears automatically
3. **Time expires**: Shows "TIME'S UP!" message
4. **Invalid data**: Shows "No Active Round"
5. **Browser tab inactive**: Timer keeps running (uses system time, not interval count)

---

## Testing the Timer

### Option 1: Use Existing Test Flow
```bash
# Terminal 1: Start local chain
cd packages/foundry
yarn chain

# Terminal 2: Deploy contracts
cd packages/foundry
yarn deploy

# Terminal 3: Start frontend
cd packages/nextjs
yarn dev
```

### Option 2: Test the Countdown
1. Create a group
2. Stake for that group (0.01 ETH minimum)
3. Trigger notification (as group creator)
4. **Watch the timer count down from 02:00** ⏱️
5. Try submitting before time runs out
6. Or wait for the timer to hit 00:00 and see "TIME'S UP!"

---

## Customization Options

Want to change timer behavior? Edit `components/CountdownTimer.tsx`:

### Change urgency thresholds:
```typescript
if (timeLeft <= 30) {        // Last 30s = RED
if (timeLeft <= 60) {        // Last 60s = ORANGE
// else GREEN
```

### Change update frequency:
```typescript
const interval = setInterval(updateTimer, 1000); // Currently 1 second
```

### Add sound alerts:
```typescript
if (timeLeft === 30) {
  playSound("warning.mp3");
}
```

### Add callback when timer expires:
```typescript
<CountdownTimer
  notificationTime={...}
  submissionWindow={...}
  isActive={...}
  onExpired={() => {
    alert("Time's up!");
    // Trigger auto-resolution?
    // Show notification?
  }}
/>
```

---

## Why This Works

✅ **Blockchain provides trustless timing**
- `block.timestamp` is immutable and verified by all nodes
- No one can "game" the deadline

✅ **Frontend provides UX**
- Real-time visual feedback
- Color coding for urgency
- No need to refresh page

✅ **Privacy preserved**
- Timer is client-side calculation
- Only shows public data (round start time + window duration)
- Your submission status is private until you submit

---

## Summary

**Your 2-minute countdown is 100% realizable and now implemented!**

The timer:
- ✅ Counts down from 02:00 to 00:00
- ✅ Shows different colors based on urgency
- ✅ Updates in real-time (every second)
- ✅ Works for all participants viewing the same round
- ✅ Is tamper-proof (based on blockchain timestamps)
- ✅ Provides clear visual feedback

Ready to demo! 🚀
