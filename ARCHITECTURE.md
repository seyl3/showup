# ShowUp Architecture - Foundry + Hardhat FHE Integration

## Overview

ShowUp uses a **dual-environment architecture** to combine Foundry's testing capabilities with Zama's FHE (Fully Homomorphic Encryption) for confidential staking.

```
┌─────────────────────────────────────────────────────────────┐
│                         FRONTEND                             │
│  - Encrypts amounts with fhevmjs                            │
│  - Calls both contracts directly                            │
└──────────────┬───────────────────────┬──────────────────────┘
               │                       │
               │                       │
        ┌──────▼──────┐         ┌─────▼──────────┐
        │ ShowUpStaking│         │ StakingFinal   │
        │  (Foundry)   │────────▶│  (Hardhat)     │
        │ Coordinator  │ resolveRound() │ FHE Engine     │
        └──────────────┘         └────────────────┘
```

## Contract Responsibilities

### ShowUpStaking (Foundry) - Lightweight Coordinator

**Location**: `/packages/foundry/contracts/ShowUpStaking.sol`
**Size**: ~490 lines (simplified from 853)

**Responsibilities**:
- ✅ Group management (create, join, leave)
- ✅ Round timing (trigger, track submission window)
- ✅ Submission tracking (who posted on time)
- ✅ Trigger slashing/rewards via StakingFinal

**Does NOT Handle**:
- ❌ Token custody
- ❌ Stake amounts
- ❌ Slashing calculations
- ❌ Reward distribution

**Key Functions**:
```solidity
constructor(address _owner, address _stakingFinal)

// Group Management
createGroup(string memory name) → uint256 groupId
joinGroup(uint256 groupId)
leaveGroup(uint256 groupId)

// Round Management
triggerNotification(uint256 groupId)
submitContent(uint256 groupId, bytes32 contentHash)
resolveRound(uint256 groupId, bytes32 encryptedSlashPercentage, bytes calldata proof)

// Configuration
updateSubmissionWindow(uint256 _submissionWindow)
updateStakingFinal(address _stakingFinal)
```

### StakingFinal (Hardhat) - FHE Financial Engine

**Location**: `/packages/scaffold-eth-zama-template/packages/hardhat/contracts/StakingFinal.sol`
**Size**: ~450 lines

**Responsibilities**:
- ✅ Holds all ERC20 tokens
- ✅ Stores encrypted stakes (euint64)
- ✅ Performs FHE slashing calculations
- ✅ Distributes rewards
- ✅ Generates encryption keys (with stake requirement check)

**Key Functions**:
```solidity
constructor(address _stakingToken)

// Staking
depositAndStake(uint256 groupId, externalEuint64 inputAmount, bytes calldata inputProof, uint256 plaintextAmount)
withdrawStake(uint256 groupId, uint256 plaintextAmount)

// Round Processing (called by ShowUpStaking)
processRound(
    uint256 groupId,
    address[] calldata users,
    bool[] calldata submittedOnTime,
    externalEuint8 inputSlashPercentage,
    bytes calldata inputProof
)

// View Functions
getStake(uint256 groupId, address user) → (euint64 amount, bool exists)
stakeExists(uint256 groupId, address user) → bool
```

## Data Flow

### 1. User Stakes

```mermaid
sequenceDiagram
    User->>Frontend: Click "Stake 1000 SUT"
    Frontend->>fhevmjs: Encrypt 1000
    fhevmjs-->>Frontend: encryptedAmount + proof
    Frontend->>StakingFinal: depositAndStake(groupId, encryptedAmount, proof, 1000)
    StakingFinal->>Token: transferFrom(user, StakingFinal, 1000)
    StakingFinal->>StakingFinal: Store encrypted stake
```

**Frontend Code**:
```typescript
const encryptedStake = await fhevm
  .createEncryptedInput(stakingFinalAddress, userAddress)
  .add64(stakeAmount)
  .encrypt();

await stakingFinal.depositAndStake(
  groupId,
  encryptedStake.handles[0],
  encryptedStake.inputProof,
  stakeAmount // plaintext for token transfer
);
```

### 2. Round Triggered

```mermaid
sequenceDiagram
    GroupCreator->>ShowUpStaking: triggerNotification(groupId)
    ShowUpStaking->>ShowUpStaking: Mark round active
    ShowUpStaking->>ShowUpStaking: Set deadline = now + 2 minutes
    ShowUpStaking-->>Frontend: Event: NotificationTriggered
    Frontend->>Users: Push notification
```

**What Happens**:
- ShowUpStaking creates a new round
- All group members are marked as participants
- Submission window starts (default: 2 minutes)
- NO stake checking happens here (done later by StakingFinal when getting encryption keys)

### 3. User Submits Content

```mermaid
sequenceDiagram
    User->>Frontend: Upload image
    Frontend->>StakingFinal: getEncryptionKey(groupId, user)
    StakingFinal->>StakingFinal: Check FHE.gte(stake, minStake)
    alt Sufficient stake
        StakingFinal-->>Frontend: encryption key
        Frontend->>Frontend: Encrypt image
        Frontend->>ShowUpStaking: submitContent(groupId, hash)
    else Insufficient stake
        StakingFinal-->>Frontend: Error: Insufficient stake
    end
```

**Key Point**: Stake requirement is enforced when user tries to get the encryption key, not during round trigger.

### 4. Round Resolved (Slashing & Rewards)

```mermaid
sequenceDiagram
    GroupCreator->>Frontend: Click "Resolve Round"
    Frontend->>fhevmjs: Encrypt slashPercentage (30%)
    fhevmjs-->>Frontend: encryptedSlash + proof
    Frontend->>ShowUpStaking: resolveRound(groupId, encryptedSlash, proof)
    ShowUpStaking->>ShowUpStaking: Build arrays [users], [submittedOnTime]
    ShowUpStaking->>StakingFinal: processRound(groupId, users, submittedOnTime, encryptedSlash, proof)
    StakingFinal->>StakingFinal: Slash non-submitters (FHE math)
    StakingFinal->>StakingFinal: Distribute rewards to submitters
    StakingFinal-->>ShowUpStaking: Success
    ShowUpStaking->>ShowUpStaking: Mark round inactive
```

**The Magic - `processRound()` in StakingFinal**:
```solidity
function processRound(
    uint256 groupId,
    address[] calldata users,
    bool[] calldata submittedOnTime,
    externalEuint8 inputSlashPercentage,
    bytes calldata inputProof
) external {
    // Step 1: Slash non-submitters
    for (uint256 i = 0; i < users.length; i++) {
        if (!submittedOnTime[i]) {
            euint64 slashedAmount = FHE.mul(stake, slashPercent);
            slashedAmount = FHE.div(slashedAmount, 100);
            newStake = FHE.sub(stake, slashedAmount);
            totalSlashed = FHE.add(totalSlashed, slashedAmount);
        }
    }

    // Step 2: Reward submitters
    euint64 rewardPerSubmitter = FHE.div(totalSlashed, submitterCount);
    for (uint256 i = 0; i < users.length; i++) {
        if (submittedOnTime[i]) {
            newStake = FHE.add(stake, rewardPerSubmitter);
        }
    }
}
```

## Why This Architecture?

### Problem: fhevm Library Incompatibility

Zama's fhevm library is **Hardhat-only**:
- Requires `@fhevm/hardhat-plugin`
- Generates temporary files during compilation
- Cannot compile in Foundry

### Solution: Separation of Concerns

**Foundry (ShowUpStaking)**:
- Fast testing with forge
- Gas-optimized coordinator logic
- Standard Solidity (no FHE dependencies)
- Tracks timing and membership

**Hardhat (StakingFinal)**:
- Full FHE support
- Handles confidential balances
- Performs encrypted calculations
- Holds tokens

### Benefits

1. **Best of Both Worlds**
   - Foundry's speed for coordinator tests
   - Hardhat's FHE capabilities for privacy

2. **Clean Separation**
   - Business logic (ShowUpStaking) separate from financial engine (StakingFinal)
   - Can upgrade FHE implementation without touching coordinator

3. **Confidentiality**
   - Stake amounts are encrypted (euint64)
   - Slashing calculations happen on encrypted values
   - Only user can decrypt their own balance

4. **Cross-Contract Calls**
   - ShowUpStaking deployed on Foundry
   - StakingFinal deployed on Hardhat
   - Both on same network, communicate via standard contract calls

## Deployment Flow

### Step 1: Deploy StakingFinal (Hardhat)

```bash
cd packages/hardhat
npm run compile
npm run deploy # Deploys to local/testnet
```

**Note the deployed address**: `0x1234...` (StakingFinal)

### Step 2: Deploy ShowUpStaking (Foundry)

```bash
cd packages/foundry
# Update deployment script with StakingFinal address
forge script script/Deploy.s.sol --broadcast
```

**Constructor**:
```solidity
new ShowUpStaking(
    owner,
    0x1234... // StakingFinal address from Step 1
)
```

### Step 3: Initialize StakingFinal

```bash
# Set encrypted slash percentage
cast send $STAKING_FINAL "initialize(bytes32,bytes)" $ENCRYPTED_SLASH $PROOF
```

## Testing Strategy

### ShowUpStaking Tests (Foundry)

**File**: `/packages/foundry/test/ShowUpStaking.t.sol`

**What to Test**:
- ✅ Group creation/joining/leaving
- ✅ Round triggering and timing
- ✅ Submission tracking
- ✅ Submission window enforcement
- ✅ Authorization (only group creator can trigger)

**What NOT to Test**:
- ❌ Stake amounts (handled by StakingFinal)
- ❌ Token transfers (handled by StakingFinal)
- ❌ Slashing calculations (handled by StakingFinal)
- ❌ Reward distribution (handled by StakingFinal)

**Mock Approach**:
```solidity
// Mock StakingFinal for testing
contract MockStakingFinal {
    function processRound(...) external returns (bool) {
        return true; // Just succeed
    }
}

// Use mock in tests
ShowUpStaking staking = new ShowUpStaking(owner, address(mockStakingFinal));
```

### StakingFinal Tests (Hardhat)

**File**: `/packages/hardhat/test/StakingFinal.ts`

**What to Test**:
- ✅ depositAndStake() with encrypted inputs
- ✅ withdrawStake() token transfers
- ✅ processRound() slashing logic
- ✅ processRound() reward distribution
- ✅ FHE operations (add, sub, mul, div)
- ✅ Permission management
- ✅ Encryption key generation with stake check

**Existing Tests** (35 passing):
- setStake, addToStake, slash, slashBatch
- addReward, addRewardsBatch
- subtractFromStake, removeStake

**New Tests Needed**:
- depositAndStake with token transfer
- withdrawStake with token return
- processRound with mixed submitters/non-submitters
- Key generation with FHE.gte() check

## Security Considerations

### 1. Cross-Contract Trust

ShowUpStaking must trust StakingFinal:
- Only call StakingFinal at the configured address
- Admin can update address via `updateStakingFinal()`

### 2. Encrypted Values

StakingFinal never sees plaintext amounts:
- Frontend encrypts with user's wallet
- StakingFinal stores ciphertext (euint64)
- Calculations use FHE operations
- Results stay encrypted

### 3. Proof Verification

All encrypted inputs require zero-knowledge proofs:
- Proves encryption was done correctly
- Prevents malicious ciphertext injection
- Verified by `FHE.fromExternal(input, proof)`

### 4. Token Custody

StakingFinal holds all tokens:
- Users approve StakingFinal (not ShowUpStaking)
- Tokens stay in StakingFinal until withdrawal
- ShowUpStaking never touches tokens

### 5. Authorization

Only specific roles can call sensitive functions:
- `triggerNotification()`: Group creator or automation contract
- `resolveRound()`: Group creator only
- `processRound()`: ShowUpStaking contract only (add access control)

## Migration Path

### Current State
- PlaintextStaking with visible uint256 amounts
- All tests passing

### Phase 1 (Current)
- ✅ StakingFinal with FHE operations
- ✅ ShowUpStaking simplified to coordinator
- ✅ Cross-contract architecture established

### Phase 2 (Next)
- 🔄 Update tests for new architecture
- 🔄 Add key generation with stake check
- ⏳ Deploy to testnet

### Phase 3 (Future)
- ⏳ Key derivation from encrypted stakes
- ⏳ Image encryption with derived keys
- ⏳ Progressive decryption mechanics

## File Structure

```
showup/
├── packages/
│   ├── foundry/                          # Coordinator contracts
│   │   ├── contracts/
│   │   │   ├── ShowUpStaking.sol         # Main coordinator (490 lines)
│   │   │   ├── ShowUpToken.sol           # Test ERC20
│   │   │   └── PlaintextStaking.sol      # Old implementation (deprecated)
│   │   ├── test/
│   │   │   ├── ShowUpStaking.t.sol       # Coordinator tests
│   │   │   └── ShowUpStaking.t.sol.original  # Backup
│   │   └── script/
│   │       └── Deploy.s.sol              # Deployment
│   │
│   └── scaffold-eth-zama-template/       # FHE contracts
│       └── packages/
│           └── hardhat/
│               ├── contracts/
│               │   └── StakingFinal.sol  # FHE engine (450 lines)
│               ├── test/
│               │   ├── StakingFinal.ts   # FHE tests
│               │   └── StakingFinal.ts.original  # Backup
│               └── deploy/
│                   └── 00_deploy.ts
│
└── ARCHITECTURE.md                        # This file
```

## Quick Reference

### ShowUpStaking Interface

```solidity
// Group Management
createGroup(string memory name) returns (uint256 groupId)
joinGroup(uint256 groupId)
leaveGroup(uint256 groupId)

// Round Flow
triggerNotification(uint256 groupId)
submitContent(uint256 groupId, bytes32 contentHash)
resolveRound(uint256 groupId, bytes32 encryptedSlash, bytes proof)

// View Functions
getGroup(uint256 groupId) returns (...)
getGroupRoundInfo(uint256 groupId) returns (...)
canParticipateInRound(uint256 groupId, address user) returns (bool, string)
```

### StakingFinal Interface

```solidity
// Staking
depositAndStake(uint256 groupId, externalEuint64 amount, bytes proof, uint256 plaintextAmount)
withdrawStake(uint256 groupId, uint256 plaintextAmount)

// Processing (called by ShowUpStaking)
processRound(uint256 groupId, address[] users, bool[] submitted, externalEuint8 slash, bytes proof)

// View Functions
getStake(uint256 groupId, address user) returns (euint64 amount, bool exists)
stakeExists(uint256 groupId, address user) returns (bool)
```

## Environment Variables

```bash
# Hardhat (for StakingFinal)
ALCHEMY_API_KEY=your_key
DEPLOYER_PRIVATE_KEY=your_key

# Foundry (for ShowUpStaking)
ETHERSCAN_API_KEY=your_key
PRIVATE_KEY=your_key

# Both need to point to same network
RPC_URL=http://localhost:8545  # or testnet
```

## Common Operations

### Check User's Stake (Frontend)

```typescript
// Query StakingFinal
const { amount, exists } = await stakingFinal.getStake(groupId, userAddress);

// Decrypt (requires user's permission)
const decryptedAmount = await fhevm.decrypt(amount, userAddress);
console.log("Stake:", decryptedAmount);
```

### Trigger Round (Frontend)

```typescript
// Call ShowUpStaking (no encryption needed)
await showUpStaking.triggerNotification(groupId);
```

### Resolve Round (Frontend)

```typescript
// Encrypt slash percentage
const encryptedSlash = await fhevm
  .createEncryptedInput(stakingFinalAddress, userAddress)
  .add8(30) // 30%
  .encrypt();

// Call ShowUpStaking which forwards to StakingFinal
await showUpStaking.resolveRound(
  groupId,
  encryptedSlash.handles[0],
  encryptedSlash.inputProof
);
```

## Troubleshooting

### "Provider type mismatch" error
- fhevm plugin expects Hardhat node, not Anvil
- Start Hardhat node: `npm run chain` in hardhat package

### "Function not found" error
- Check StakingFinal address in ShowUpStaking
- Verify both contracts on same network
- Check function signature matches

### "Insufficient stake" error
- User hasn't staked enough
- Call `stakingFinal.depositAndStake()` first
- Check with `stakingFinal.getStake()`

### Tests failing after refactor
- ShowUpStaking tests should NOT test stake logic
- Remove tests for token transfers, slashing, rewards
- Keep tests for groups, rounds, submissions

---

**Last Updated**: 2025-10-19
**Version**: 1.0 (Post-Refactor)
