# Chainlink Automation - Quick Start Guide

## What Was Added

I've integrated **Chainlink oracles** into your ShowUp app to enable **automated random daily notifications**. Here's what's new:

### New Smart Contracts

1. **ChainlinkMocks.sol** - Mock VRF and Automation for local testing
2. **ShowUpAutomation.sol** - Main automation logic (triggers notifications at random hours)
3. **ShowUpStaking.sol** (modified) - Added automation support

### New Frontend Component

- **AutomationStatus.tsx** - Shows automation status with live countdown timer

### New Tests

- **ShowUpAutomation.t.sol** - Comprehensive test suite (20+ tests)

### New Deployment Script

- **DeployWithAutomation.s.sol** - Deploy all contracts including Chainlink mocks

---

## How It Works

```
1. Group creator enables automation
   ↓
2. Chainlink VRF generates random hour (0-23)
   ↓
3. Every day at that hour, notification triggers
   ↓
4. New random hour generated for next day
   ↓
5. Repeat daily
```

---

## Quick Start (5 Steps)

### Step 1: Compile Contracts

```bash
cd packages/foundry
forge build
```

You should see:
```
[⠊] Compiling...
[⠒] Compiling 6 files with 0.8.20
[⠢] Solc 0.8.20 finished in X.XXs
Compiler run successful!
```

### Step 2: Run Tests

```bash
forge test --match-contract ShowUpAutomationTest -vvv
```

You should see all tests passing:
```
Running 20 tests for test/ShowUpAutomation.t.sol:ShowUpAutomationTest
[PASS] test_RegisterAutomation()
[PASS] test_VRF_FulfillRandomWords()
[PASS] test_PerformUpkeep_TriggersNotification()
...
Test result: ok. 20 passed; 0 failed
```

### Step 3: Start Anvil

In terminal 1:
```bash
cd packages/foundry
make chain
```

### Step 4: Deploy with Automation

In terminal 2:
```bash
cd packages/foundry
make deploy-automation
```

**Save the contract addresses** from the output!

### Step 5: Test It!

#### Via Cast (Command Line)

```bash
# Set variables (replace with your addresses)
export STAKING=0x5FbDB2315678afecb367f032d93F642f64180aa3
export AUTOMATION=0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
export VRF=0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0
export GROUP_CREATOR_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

# 1. Create group
GROUP_ID=$(cast send $STAKING "createGroup(string)" "Test Group" \
  --rpc-url localhost --private-key $GROUP_CREATOR_KEY | grep -oP 'logs.*' | ...)

# 2. Stake
cast send $STAKING "stakeForGroup(uint256)" $GROUP_ID \
  --value 0.01ether --rpc-url localhost --private-key $GROUP_CREATOR_KEY

# 3. Register automation
cast send $AUTOMATION "registerGroupAutomation(uint256)" $GROUP_ID \
  --rpc-url localhost --private-key $GROUP_CREATOR_KEY

# 4. Fulfill VRF (request ID = 1)
cast send $VRF "fulfillRandomWordsWithMockData(uint256,uint32)" 1 1 \
  --rpc-url localhost --private-key $GROUP_CREATOR_KEY

# 5. Check automation status
cast call $AUTOMATION "getGroupAutomation(uint256)" $GROUP_ID --rpc-url localhost

# 6. Manual trigger for testing
cast send $AUTOMATION "manualTrigger(uint256)" $GROUP_ID \
  --rpc-url localhost --private-key $GROUP_CREATOR_KEY
```

#### Via Frontend

1. **Start frontend**:
   ```bash
   cd packages/nextjs
   yarn dev
   ```

2. **Open** http://localhost:3000

3. **Use the AutomationStatus component** (if integrated into your group page)

---

## Understanding the Output

### When you register automation:

```
Event: RandomHourRequested
  groupId: 1
  requestId: 1
```

### After fulfilling VRF:

```
Event: RandomHourReceived
  groupId: 1
  randomHour: 14  // 2 PM
```

### Checking status:

```bash
cast call $AUTOMATION "getGroupAutomation(uint256)" 1 --rpc-url localhost
```

Returns tuple:
```
(
  true,        // isActive
  0,           // lastTriggerTime (0 = never triggered)
  14,          // nextTriggerHour (14 = 2 PM)
  false,       // waitingForRandomness
  43200        // timeUntilNextTrigger (in seconds)
)
```

### After triggering:

```
Event: NotificationTriggered
  groupId: 1
  timestamp: 1234567890
  nextHour: 18  // Tomorrow at 6 PM
```

---

## Integration with Your App

### Add to Group Page

```tsx
// In your group component
import { AutomationStatus } from "~~/components/AutomationStatus";

export default function GroupPage({ groupId }: { groupId: bigint }) {
  const { address } = useAccount();
  const { data: groupData } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "groups",
    args: [groupId],
  });

  return (
    <div>
      {/* Your existing group UI */}

      {/* Add automation section */}
      <div className="mt-6">
        <AutomationStatus
          groupId={groupId}
          groupCreator={groupData?.creator}
          currentUserAddress={address}
        />
      </div>
    </div>
  );
}
```

---

## Common Issues & Solutions

### Issue: "Request not found" when fulfilling VRF

**Solution**: The request ID increments. First request is 1, second is 2, etc.

```bash
# Check VRF events to find request ID
cast logs --from-block 0 --address $VRF --rpc-url localhost
```

### Issue: "Upkeep not needed"

**Cause**: Not at the scheduled hour yet, or already triggered today.

**Solution**:
- Check next trigger hour: `getGroupAutomation(groupId)`
- Use manual trigger for testing: `manualTrigger(groupId)`
- Or warp time in Anvil:
  ```bash
  # Warp to 2 PM today
  TIMESTAMP=$(date -d "today 14:00:00" +%s)
  cast rpc evm_setNextBlockTimestamp $TIMESTAMP --rpc-url localhost
  cast rpc evm_mine --rpc-url localhost
  ```

### Issue: Compilation errors

**Solution**: Run `forge clean && forge build`

---

## What's Different from Manual Triggering?

### Before (Manual):
```
Group creator clicks "Trigger Notification" button
  ↓
Everyone gets notified immediately
```

### After (Automated):
```
Group creator enables automation once
  ↓
System triggers automatically every day at random hour
  ↓
No more manual clicking needed!
```

---

## Files Changed/Added

### Smart Contracts
- ✅ `contracts/ChainlinkMocks.sol` (NEW)
- ✅ `contracts/ShowUpAutomation.sol` (NEW)
- ✅ `contracts/ShowUpStaking.sol` (MODIFIED - added automation support)

### Tests
- ✅ `test/ShowUpAutomation.t.sol` (NEW)

### Scripts
- ✅ `script/DeployWithAutomation.s.sol` (NEW)
- ✅ `script/TestAutomation.s.sol` (NEW - helper script)

### Build
- ✅ `Makefile` (MODIFIED - added `make deploy-automation`)

### Frontend
- ✅ `components/AutomationStatus.tsx` (NEW)

### Documentation
- ✅ `CHAINLINK_AUTOMATION_GUIDE.md` (NEW - detailed guide)
- ✅ `QUICKSTART_CHAINLINK.md` (NEW - this file)

---

## Next Steps

1. ✅ **Test locally** - Run tests and deploy to Anvil
2. ⏭️ **Update frontend** - Integrate AutomationStatus component into your group pages
3. ⏭️ **Generate ABIs** - Run `make generate-abis` to export contract interfaces
4. ⏭️ **Test end-to-end** - Create group → Enable automation → Test cycle
5. 🎯 **For Sepolia** - See `CHAINLINK_AUTOMATION_GUIDE.md` for production deployment

---

## Testing Checklist

- [ ] Contracts compile without errors
- [ ] All tests pass
- [ ] Deploy to local Anvil
- [ ] Register automation for a group
- [ ] Fulfill VRF request
- [ ] Check automation status
- [ ] Manual trigger works
- [ ] Frontend component displays correctly

---

## Help & Support

- **Detailed guide**: See `CHAINLINK_AUTOMATION_GUIDE.md`
- **Test examples**: See `test/ShowUpAutomation.t.sol`
- **Deployment logs**: Check terminal output from `make deploy-automation`

**Built for ShowUp @ Blockchain Hackathon Rome 2025** 🚀
