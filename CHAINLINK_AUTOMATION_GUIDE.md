# Chainlink Automation Integration Guide

## Overview

This guide explains how to use Chainlink oracles for **automated random notifications** in the ShowUp app. The system triggers notifications **once per day at a random hour** using:

- **Chainlink VRF (Verifiable Random Function)**: Generates provably random hours (0-23)
- **Chainlink Automation (Keepers)**: Automatically triggers notifications at scheduled times

## Architecture

```
┌─────────────────────┐
│   Group Creator     │
│  Registers Group    │
└──────────┬──────────┘
           │
           v
┌─────────────────────┐     Request Random Hour
│  ShowUpAutomation   ├────────────────────────┐
│   (Main Contract)   │                        │
└──────────┬──────────┘                        v
           │                         ┌──────────────────┐
           │ Triggers at             │ VRFCoordinator   │
           │ Random Hour             │  (Mock/Real)     │
           v                         └────────┬─────────┘
┌─────────────────────┐                       │
│   ShowUpStaking     │                       │
│  (Notifications)    │<──────────────────────┘
└─────────────────────┘     Returns Random Hour
```

## Smart Contracts

### 1. ChainlinkMocks.sol
Mock contracts for local Anvil testing:
- `VRFCoordinatorV2Mock`: Simulates Chainlink VRF
- `AutomationRegistryMock`: Simulates Chainlink Automation

### 2. ShowUpAutomation.sol
Main automation contract that:
- Manages automation registration per group
- Requests random hours from VRF
- Checks if it's time to trigger (via Automation)
- Triggers notifications on ShowUpStaking

### 3. ShowUpStaking.sol (Modified)
Added automation support:
- `automationContract` state variable
- `setAutomationContract()` - Set authorized automation contract
- `onlyGroupCreatorOrAutomation` modifier
- `getGroupCreator()` - Helper for automation
- `groupExists()` - Helper for automation

## Deployment

### Local Anvil Deployment

1. **Start Anvil chain**:
   ```bash
   cd packages/foundry
   make chain
   ```

2. **Deploy with automation** (in new terminal):
   ```bash
   cd packages/foundry
   make deploy-automation
   ```

   This deploys:
   - VRFCoordinatorV2Mock
   - AutomationRegistryMock
   - ShowUpStaking
   - ShowUpAutomation

3. **Note the contract addresses** from deployment output

### Sepolia Deployment (Future)

For production on Sepolia testnet:

1. Update `.env` with:
   ```
   SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
   CHAINLINK_VRF_COORDINATOR=0x... (Sepolia VRF address)
   ```

2. Get LINK tokens from [Sepolia faucet](https://faucets.chain.link/)

3. Deploy and fund subscription

## Usage Workflow

### Step 1: Create a Group (Already Implemented)

```solidity
// Group creator creates group
uint256 groupId = showUpStaking.createGroup("My Group");

// Members join and stake
showUpStaking.joinGroup(groupId);
showUpStaking.stakeForGroup{value: 0.01 ether}(groupId);
```

### Step 2: Register Group for Automation

**As group creator:**

```solidity
// Register the group for daily automated notifications
showUpAutomation.registerGroupAutomation(groupId);
```

This:
1. Activates automation for the group
2. Requests a random hour (0-23) from VRF
3. Emits `RandomHourRequested` event

### Step 3: Fulfill VRF Request (Local Testing)

**Manual fulfillment for Anvil testing:**

```solidity
// Get the VRF request ID from event logs
uint256 requestId = 1; // First request

// Fulfill with mock random data
vrfCoordinator.fulfillRandomWordsWithMockData(requestId, 1);
```

This generates a pseudo-random hour between 0-23.

**In production (Sepolia/Mainnet):** Chainlink nodes automatically fulfill VRF requests.

### Step 4: Check Automation Status

```solidity
(
    bool isActive,
    uint256 lastTriggerTime,
    uint256 nextTriggerHour,
    bool waitingForRandomness,
    uint256 timeUntilNextTrigger
) = showUpAutomation.getGroupAutomation(groupId);
```

- `isActive`: Automation enabled
- `nextTriggerHour`: 0-23, the hour of day when next trigger occurs
- `waitingForRandomness`: True if waiting for VRF response
- `timeUntilNextTrigger`: Seconds until next notification

### Step 5: Trigger Notifications

#### Option A: Manual Trigger (Testing)

```solidity
// Group creator can manually trigger for testing
showUpAutomation.manualTrigger(groupId);
```

#### Option B: Automation Registry (Recommended for Testing)

```solidity
// Register upkeep
uint256[] memory groupIds = new uint256[](1);
groupIds[0] = groupId;
bytes memory checkData = abi.encode(groupIds);

uint256 upkeepId = automationRegistry.registerUpkeep(
    address(showUpAutomation),
    checkData
);

// Manually perform upkeep
automationRegistry.performUpkeepManual(upkeepId);
```

#### Option C: Automatic (Production)

In production on Sepolia/Mainnet:
1. Register upkeep on Chainlink Automation
2. Fund upkeep with LINK tokens
3. Chainlink nodes automatically call `checkUpkeep()` every block
4. When conditions met, nodes call `performUpkeep()`

### Step 6: Daily Cycle

Once triggered:
1. Notification sent to all group members (via ShowUpStaking)
2. New random hour requested from VRF for tomorrow
3. Cycle repeats daily

## Frontend Integration

### Using the AutomationStatus Component

```tsx
import { AutomationStatus } from "~~/components/AutomationStatus";

// In your group page
<AutomationStatus
  groupId={groupId}
  groupCreator={groupCreatorAddress}
  currentUserAddress={userAddress}
/>
```

**Features:**
- Shows automation status (active/inactive)
- Displays next trigger time with live countdown
- Group creator controls: Enable, Disable, Manual Trigger
- Regular members see minimal status info

## Testing

### Run Automation Tests

```bash
cd packages/foundry
forge test --match-contract ShowUpAutomationTest -vvv
```

### Test Coverage

Tests include:
- ✅ Registration and deactivation
- ✅ VRF random hour generation
- ✅ Upkeep check conditions
- ✅ Notification triggering
- ✅ Multi-day cycles
- ✅ Access control
- ✅ Time calculations
- ✅ Admin functions

### Manual Testing Flow

1. **Deploy contracts**:
   ```bash
   make deploy-automation
   ```

2. **Create group and register automation** (via frontend or CLI)

3. **Fulfill VRF**:
   ```bash
   cast send $VRF_ADDRESS "fulfillRandomWordsWithMockData(uint256,uint32)" 1 1 \
     --rpc-url localhost --private-key $PRIVATE_KEY
   ```

4. **Check next trigger time**:
   ```bash
   cast call $AUTOMATION_ADDRESS "getGroupAutomation(uint256)" $GROUP_ID \
     --rpc-url localhost
   ```

5. **Warp to trigger time** (Foundry):
   ```bash
   cast rpc evm_setNextBlockTimestamp $TARGET_TIMESTAMP --rpc-url localhost
   cast rpc evm_mine --rpc-url localhost
   ```

6. **Manually perform upkeep**:
   ```bash
   cast send $AUTOMATION_ADDRESS "manualTrigger(uint256)" $GROUP_ID \
     --rpc-url localhost --private-key $CREATOR_KEY
   ```

## How It Works: Random Daily Notifications

### Timeline Example

```
Day 1:
├─ 00:00  Group registered, VRF requested
├─ 00:01  VRF returns random hour: 14 (2 PM)
├─ 14:00  ✓ Automation triggers notification
├─ 14:00  New VRF requested for tomorrow
└─ 14:01  VRF returns: 9 (9 AM)

Day 2:
├─ 09:00  ✓ Automation triggers notification
├─ 09:00  New VRF requested
└─ 09:01  VRF returns: 18 (6 PM)

Day 3:
└─ 18:00  ✓ Automation triggers notification
```

### Upkeep Logic

```solidity
function checkUpkeep(bytes calldata checkData) external view
    returns (bool upkeepNeeded, bytes memory performData)
{
    // 1. Get current hour (0-23)
    uint256 currentHour = (block.timestamp / 1 hours) % 24;

    // 2. Get current day
    uint256 currentDay = block.timestamp / 1 days;

    // 3. For each group in checkData:
    //    - Is automation active?
    //    - Not waiting for VRF?
    //    - Current hour matches scheduled hour?
    //    - Not already triggered today?

    // 4. Return groups that need triggering
}
```

## Gas Optimization Tips

- **Batch groups**: Check multiple groups in one upkeep call
- **Selective checking**: Only check groups with active automation
- **Off-chain monitoring**: Use events to track which groups need checking

## Security Considerations

1. **VRF Randomness**:
   - Mock VRF uses `block.timestamp` - NOT SECURE for production
   - Use real Chainlink VRF on mainnet for secure randomness

2. **Automation Authorization**:
   - Only `automationContract` can trigger on behalf of group creator
   - Set via `setAutomationContract()` (owner only)

3. **Rate Limiting**:
   - Maximum 1 trigger per day per group
   - Checked via `lastTriggerTime` comparison

## Troubleshooting

### VRF Request Not Fulfilled

**Problem**: Automation stays in "waiting for randomness"

**Solutions**:
- **Anvil**: Manually call `fulfillRandomWordsWithMockData()`
- **Sepolia**: Check subscription has LINK balance
- **Sepolia**: Verify request ID in VRF UI

### Upkeep Not Triggering

**Problem**: At scheduled hour but no notification

**Solutions**:
1. Check `checkUpkeep()` returns true:
   ```bash
   cast call $AUTOMATION "checkUpkeep(bytes)" $(cast abi-encode "f(uint256[])" "[$GROUP_ID]")
   ```

2. Verify automation is active:
   ```bash
   cast call $AUTOMATION "getGroupAutomation(uint256)" $GROUP_ID
   ```

3. Ensure not already triggered today

4. Manually trigger for testing:
   ```bash
   cast send $AUTOMATION "manualTrigger(uint256)" $GROUP_ID
   ```

### Time Calculation Issues

**Problem**: Countdown shows wrong time

**Solutions**:
- Check `block.timestamp` on chain
- Verify next hour is set correctly
- Frontend should refresh data regularly

## Migration Path to Production

### Phase 1: Anvil (Current)
- Use mock contracts
- Manual VRF fulfillment
- Manual upkeep triggering

### Phase 2: Sepolia Testnet
1. Deploy to Sepolia
2. Register VRF subscription
3. Fund with testnet LINK
4. Register Chainlink Automation upkeep
5. Test with real Chainlink nodes

### Phase 3: Mainnet
1. Audit smart contracts
2. Deploy to mainnet
3. Fund with production LINK
4. Monitor via Chainlink dashboard

## Contract Addresses (After Deployment)

Update these after running `make deploy-automation`:

```typescript
// packages/nextjs/contracts/deployedContracts.ts
export const deployedContracts = {
  31337: {
    VRFCoordinatorV2Mock: {
      address: "0x...",
      abi: [...]
    },
    AutomationRegistryMock: {
      address: "0x...",
      abi: [...]
    },
    ShowUpStaking: {
      address: "0x...",
      abi: [...]
    },
    ShowUpAutomation: {
      address: "0x...",
      abi: [...]
    }
  }
}
```

## Additional Resources

- [Chainlink VRF Docs](https://docs.chain.link/vrf/v2/introduction)
- [Chainlink Automation Docs](https://docs.chain.link/chainlink-automation/introduction)
- [Scaffold-ETH 2 Docs](https://docs.scaffoldeth.io/)
- [ShowUp Project README](./README.md)

## Support

For issues or questions:
1. Check test suite: `forge test --match-contract ShowUpAutomationTest -vvv`
2. Review deployment logs
3. Check events emitted by contracts
4. Use `console.log()` in contracts for debugging

---

**Built with Chainlink oracles for ShowUp @ Blockchain Hackathon Rome 2025**
