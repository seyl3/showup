# ShowUp

**Be authentic. Be on time. Get rewarded.**

ShowUp is a blockchain-enhanced social app inspired by BeReal that uses economic incentives to restore authenticity in social sharing. Unlike traditional social apps where users can delay posts for "perfect moments," ShowUp uses a transparent staking and slashing mechanism to financially reward punctuality and authenticity.

## Table of Contents

- [Overview](#overview)
- [The Two Versions](#the-two-versions)
- [Core Features](#core-features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Smart Contracts](#smart-contracts)
- [Deployment](#deployment)
- [License](#license)

---

## Overview

ShowUp addresses a fundamental problem in social media: the loss of authenticity. When users can delay their posts to capture "better" moments, the spontaneous nature of authentic sharing disappears.

**The Solution:** A friend-to-friend staking system where users:
- Stake tokens to participate in daily photo challenges
- Have a limited time window (2 minutes) to post after receiving a notification
- Get slashed if they miss the deadline
- Earn rewards from slashed stakes when they post on time

This creates a transparent, economically self-enforcing mechanism for authentic social sharin !

## The Two Versions

ShowUp offers **two distinct versions** to serve different user needs and privacy preferences:

### Version 1: Privacy-First (Zama FHE Integration)

**For users who prioritize privacy and transparency**

This version uses Fully Homomorphic Encryption (FHE) via Zama to keep sensitive user data encrypted while maintaining verifiable on-chain state.

**Features:**
- **Encrypted Stakes**: User stake amounts are encrypted using Zama's FHE
- **Private Streaks**: Win/loss streaks and participation history remain confidential
- **Hidden Balances**: Other users cannot see your exact stake or earnings
- **Transparent Verification**: All cryptographic proofs are publicly verifiable without revealing actual values
- **Zero-Knowledge Slashing**: Penalties and rewards are calculated on encrypted data
- **Network**: Sepolia testnet (for Zama FHE compatibility)

**Trade-offs:**
- More complex user experience
- Slightly higher gas costs due to FHE operations
- Additional cryptographic complexity
- Limited to  Eth Sepolia network initially

**Ideal for:**
- Privacy-conscious users
- Communities wanting financial discretion
- Users concerned about public balance exposure
- Advanced crypto users comfortable with cutting-edge tech

### Version 2: Consumer-Friendly Base Mini App

**For mainstream users who want simplicity and low costs**

This is the streamlined, production-ready version optimized for the Base L2 network with a focus on user experience and accessibility.

**Features:**
- **Simple Onboarding**: One-click wallet connection via Privy
- **ENS Integration**: Automatic .showup.eth subdomain for each user
- **Low Gas Fees**: Deployed on Base for minimal transaction costs
- **Fast Transactions**: Near-instant confirmation times
- **Mobile-Optimized**: Responsive design for mobile-first usage
- **Clear UI**: Beautiful, intuitive interface showing stakes, groups, and rounds
- **Network**: Base Sepolia testnet / Base mainnet

**Trade-offs:**
- Stakes and balances are publicly visible
- Less privacy for financial participation data
- Standard blockchain transparency

**Ideal for:**
- New crypto users
- Social groups prioritizing convenience
- Users who prefer mobile-first experiences
- Communities comfortable with public participation data

---

## Core Features

Shared across both versions:

### Group-Based Staking
- Create or join groups with friends
- Each group has independent staking pools
- Group creators can trigger daily notifications
- Per-group participation tracking

### Daily Challenges
- Random-time notifications via block-based timing
- 2-minute submission window (10 blocks on Sepolia)
- Submit photo hash with timestamp proof
- Automatic round resolution with rewards distribution

### Economic Incentives
- **Stake:** Users deposit 0.01 ETH per group
- **Slash:** 30% penalty for missing submission deadlines
- **Reward:** Slashed funds redistributed to punctual participants
- **Top-up:** Automatic stake deactivation if balance too low

### Social Features
- ENS-based identity (.showup.eth subdomains)
- Group membership management
- Round participation history
- Real-time countdown timers

### Transparent Governance
- On-chain parameter updates
- Emergency round cancellation
- Configurable staking/slashing rates
- Public audit trail

---

## Tech Stack

Used the Scaffold eth 2 framework to initiate the frontend and smart-contract environment

### Frontend
- **Framework:** Next.js 15.2.3 with React 19
- **Styling:** TailwindCSS 4.1.3 + DaisyUI 5.0.9
- **Wallet:** Privy for seamless authentication
- **Web3:** Wagmi 2.16.4 + Viem 2.34.0 + RainbowKit 2.2.8
- **Identity:** ENS for human-readable usernames znd for storing profile metadata 

### Smart Contracts
- **Language:** Solidity 
- **Framework:** Foundry
- **Standards:** ERC-7984 compatible (Zama wrapped tokens for privacy version)
- **Testing:** Forge & Hardhat for Zama with comprehensive test suite

### Blockchain
- **Base Version:** Base Sepolia/Mainnet (low-cost L2)
- **Privacy Version:** Sepolia (Zama FHE compatibility)
- **Timing:** Block-based (no oracles needed)

### Privacy Layer (Version 1 Only)
- **Zama FHE:** Fully Homomorphic Encryption for private balances
- **Client-side Encryption:** Metadata and streaks encrypted before submission
- **Verifiable Proofs:** On-chain cryptographic verification without revealing values


## Getting Started

### Prerequisites

- Node.js >= 20.18.3
- Yarn 3.2.3
- Git
- Foundry (for smart contract development)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd showup
   ```

2. **Install dependencies**
   ```bash
   yarn install
   ```

3. **Set up environment variables**

   For the Next.js frontend (`packages/nextjs/.env.local`):
   ```bash
   NEXT_PUBLIC_ALCHEMY_API_KEY=your_alchemy_key
   NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID=your_wallet_connect_id
   ```

   For Foundry contracts (`packages/foundry/.env`):
   ```bash
   DEPLOYER_PRIVATE_KEY=your_private_key_here
   ETHERSCAN_API_KEY=your_etherscan_api_key
   ```

### Running Locally

#### Option 1: Local Development Chain

1. **Start local blockchain**
   ```bash
   yarn chain
   ```

2. **Deploy contracts** (in new terminal)
   ```bash
   yarn deploy
   ```

3. **Start frontend** (in new terminal)
   ```bash
   yarn start
   ```

4. **Access the app**
   ```
   http://localhost:3000
   ```

#### Option 2: Base Sepolia Testnet

1. **Deploy to Base Sepolia**
   ```bash
   cd packages/foundry
   forge script script/Deploy.s.sol --rpc-url base-sepolia --broadcast --verify
   ```

2. **Update contract addresses** in `packages/nextjs/scaffold.config.ts`

3. **Start frontend**
   ```bash
   yarn start
   ```

## How It Works

### User Journey

1. **Connect Wallet**
   - Connect via Rainbow (supports all major wallets)
   - Automatically checks for .showup.eth subdomain ownership

2. **Create Username** (First-time users)
   - Choose a unique username (3-20 characters)
   - Mint free .showup.eth subdomain NFT
   - Subdomain transferred to your wallet

3. **Join or Create Group**
   - Create a new group or join existing via Group ID
   - Each group functions independently

4. **Stake to Participate**
   - Deposit 0.01 ETH to activate stake for a group
   - Stake persists across rounds
   - Top-up if balance falls below minimum

5. **Daily Notification**
   - Group creator (or automated system) triggers notification
   - All members with sufficient stake can participate
   - 2-minute countdown begins

6. **Submit Post**
   - Upload photo (hash stored on-chain)
   - Must submit within 10 blocks (~2 minutes)
   - Late submission = ineligible for round

7. **Round Resolution**
   - After submission window closes, group creator resolves
   - Late users slashed 30% of stake
   - Punctual users receive proportional rewards
   - Stakes update automatically

8. **Repeat Daily**
   - New round can trigger 24 hours after last (7200 blocks)
   - Build streaks, earn rewards, stay accountable

### Block-Based Timing

ShowUp uses deterministic block-based timing instead of oracles:

- **Daily Cooldown:** 7200 blocks (~24 hours on Sepolia)
- **Submission Window:** 10 blocks (~2 minutes)
- **No Oracles Needed:** Fully on-chain, trustless timing
- **Gas Efficient:** Simple `block.number` comparisons

Example:
```solidity
// Notification triggered at block 1000
notificationBlock = 1000;
submissionDeadlineBlock = 1010;  // 1000 + 10

// User submits at block 1008 → ✅ ON TIME
// User submits at block 1011 → ❌ TOO LATE
```

---

## Smart Contracts

### ShowUpStaking.sol

Main contract handling all core functionality:

**Key Functions:**

| Function | Description |
|----------|-------------|
| `createGroup(string name)` | Create a new group, become creator |
| `joinGroup(uint256 groupId)` | Join existing group |
| `leaveGroup(uint256 groupId)` | Leave a group, lose access |
| `stakeForGroup(uint256 groupId)` | Deposit/top-up stake (payable) |
| `withdrawGroupStake(uint256 groupId)` | Withdraw stake (only when no active round) |
| `triggerNotification(uint256 groupId)` | Start new round (creator or automation) |
| `submitPost(uint256 groupId, bytes32 hash)` | Submit post hash during window |
| `resolveRound(uint256 groupId)` | End round, distribute rewards/penalties |

**View Functions:**

| Function | Description |
|----------|-------------|
| `getGroup(uint256 groupId)` | Get group details |
| `getGroupMembers(uint256 groupId)` | List all members |
| `getUserGroups(address user)` | Get user's group IDs |
| `getGroupStake(uint256 groupId, address user)` | Check user's stake |
| `getGroupRoundInfo(uint256 groupId)` | Current round status |
| `canTriggerNotification(uint256 groupId)` | Check if 24h cooldown passed |
| `getBlocksRemaining(uint256 groupId)` | Blocks left to submit |

**Parameters:**

- `stakeAmount`: 0.01 ETH (configurable by owner)
- `slashingFraction`: 30% (configurable by owner)
- `BLOCKS_PER_DAY`: 7200 blocks (~24 hours)
- `SUBMISSION_WINDOW_BLOCKS`: 10 blocks (~2 minutes)

### Contract Address

**Base Sepolia:**
```
<deployed-contract-address-here>
```

**Sepolia (Privacy Version):**
```
<deployed-contract-address-here>
```

---

## Deployment

### Deploy to Base Sepolia

```bash
cd packages/foundry

# Set up your .env with DEPLOYER_PRIVATE_KEY
forge script script/Deploy.s.sol \
  --rpc-url base-sepolia \
  --broadcast \
  --verify
```

### Deploy to Sepolia (Privacy Version)

```bash
cd packages/foundry

forge script script/Deploy.s.sol \
  --rpc-url sepolia \
  --broadcast \
  --verify
```

### Verify Contracts

```bash
yarn foundry:verify --network base-sepolia
```

### Update Frontend Config

After deployment, update `packages/nextjs/scaffold.config.ts`:

```typescript
const scaffoldConfig = {
  targetNetworks: [chains.baseSepolia], // or chains.sepolia
  // ... update deployed contract addresses
};
```

---

## Testing

### Run Smart Contract Tests

```bash
yarn foundry:test
```

### Run with Verbosity

```bash
cd packages/foundry
forge test -vvv
```

### Test Coverage

```bash
forge coverage
```

### Gas Report

```bash
forge test --gas-report
```

---

---

## Roadmap

Go viral baby

---

## Sponsor Integrations

This project integrates technology from multiple hackathon sponsors:

| Sponsor | Integration | Purpose |
|---------|-------------|---------|
| **Base** | L2 Deployment | Fast, low-cost transactions on Ethereum L2 |
| **ENS** | Username System | Human-readable .showup.eth subdomains |
| **BuidlGuidl** | ScaffoldETH-2 | Development framework and UI components |
| **Zama** | FHE Encryption | Privacy-preserving encrypted stakes (v1) |
| **XMTP** | Messaging | Encrypted peer-to-peer comments (planned) |

---

## Contributing

Repost on farcaster guys

---


## License

MIT License - see LICENSE file for details

---

## Team

Built with ❤️ during ETHRome Hackathon 2025

- **Alex** - XMTP & Zama Integration, Pitch
- **Elyes** - Smart Contracts, Base, ENS, ScaffoldETH
- **Jeanne** - Frontend, Design, Pitch

---

## Acknowledgments

- BuidlGuidl for ScaffoldETH-2 framework
- Base team for L2 infrastructure
- ENS for decentralized identity
- Zama for FHE privacy tech
- XMTP for messaging protocol

---

*Be authentic. Be on time. Get rewarded.*
