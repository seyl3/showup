# ShowUp — Blockchain-Enhanced Social App

## 🧠 Project Overview

**ShowUp** is a decentralized social app inspired by **BeReal**, reimagined to restore authenticity and punctuality in social sharing through a **staking & slashing incentive system**.  
The goal is to encourage users to post their “BeReal moments” on time by making punctuality *rewarded* and procrastination *costly*.

Unlike BeReal, where users often delay posts for “cinematic” moments, ShowUp introduces a **peer-to-peer staking layer**: users stake tokens, and those who fail to post on time are *slashed*, with rewards redistributed to the punctual ones.

Blockchain is used invisibly in the background — ensuring transparency, fairness, and privacy — while keeping the UX *fully user-first*.

---

## 🚀 Core Idea

- **Problem:** Users delay their BeReal posts to appear more interesting, undermining the original purpose of the app.  
- **Solution:** Add a transparent, privacy-preserving staking/slashing mechanism that financially and socially rewards authenticity.
- **Mechanism:**
  - Each user deposits a stake `s`.
  - When the daily “ShowUp” notification arrives, they have a fixed window `T_window` to post.
  - Users who fail to post on time lose a fraction `f*s` of their stake.
  - Lost stakes are redistributed (`R`) among punctual users or added to a community pool.
- **Incentive condition:**  
  Users prefer posting on time if  
  `R + f*s ≥ B + C`  
  where `B` = subjective benefit of waiting for a “cinematic” moment, `C` = small effort cost.  

---

## 🧩 Tech Stack

### Frontend
- **Framework:** Next.js 15.2.3 (React 19)
- **UI:** TailwindCSS 4.1.3 + DaisyUI 5.0.9
- **Wallet Connection:** Privy
- **Identity:** ENS integration for usernames
- **Data Flow:** XMTP for peer-to-peer comments and encrypted messages
- **Base Deployment:** BuidlGuidl Scaffold-ETH 2 (Base network)

### Smart Contracts
- **Language:** Solidity (using Foundry)
- **Network:** Base Testnet
- **Staking/Slashing Contract:** Custom ERC-7984 compatible logic using Zama’s wrapped token standard
- **Zama FHE:** used for encryption/decryption of metadata and hidden balances (streaks, stakes)
- **ENS:** each user gets or registers an ENS upon sign-up

### Web3 Stack
- Wagmi 2.16.4  
- Viem 2.34.0  
- RainbowKit 2.2.8  

### Architecture
```
showup/
├── packages/
│   ├── nextjs/        # Frontend React app
│   └── foundry/       # Smart contracts (staking, reward logic)
```

---

## 🏗️ Development Setup

### Prerequisites
- Node.js (v18+)
- Yarn 3.2.3
- Foundry
- GitHub CLI (optional for repo automation)

### Installation
```bash
# Clone repo
git clone <repo-url>
cd showup

# Install dependencies
yarn install

# Setup Foundry
cd packages/foundry
yarn install
```

### Running the Dev Environment
1. **Start local blockchain**
   ```bash
   cd packages/foundry
   yarn chain
   ```
2. **Deploy contracts**
   ```bash
   cd packages/foundry
   yarn deploy
   ```
3. **Start frontend**
   ```bash
   cd packages/nextjs
   yarn dev
   ```
Frontend runs at: http://localhost:3000

---

## 🧪 Available Scripts

### Frontend
| Command | Description |
|----------|--------------|
| `yarn dev` | Start development server |
| `yarn build` | Build for production |
| `yarn start` | Start production build |
| `yarn lint` | Lint code |
| `yarn format` | Format with Prettier |

### Smart Contracts
| Command | Description |
|----------|--------------|
| `yarn chain` | Start local blockchain |
| `yarn deploy` | Deploy contracts |
| `yarn test` | Run Foundry tests |
| `yarn compile` | Compile contracts |
| `yarn verify` | Verify contracts |

---

## 🎮 App Flow (MVP)

1. **User Registration**
   - Connect wallet (Privy)
   - Auto-register or link ENS name
   - Deposit a fixed stake

2. **Daily Notification**
   - System triggers a random-time “ShowUp” event.
   - Users have `T_window` (e.g., 2 minutes) to post their photo.

3. **Submission**
   - User uploads photo → client encrypts metadata (timestamp, streak).
   - Image stored via XMTP (encrypted) or IPFS (if chosen).
   - Hash of metadata recorded on-chain for proof-of-timeliness.

4. **Resolution**
   - After window ends, smart contract compares submissions.
   - Late or missing users are slashed (`f*s`), punctual ones rewarded (`R`).

5. **Comments & Interaction**
   - Friends comment via XMTP threads.
   - Optional “gallery” shows previous posts (mosaic layout).

---

## 🔐 Privacy Model

| Layer | Function | Tool |
|--------|-----------|------|
| **Identity** | Public ENS (user handle) | ENS |
| **Messages & Comments** | End-to-end encrypted | XMTP |
| **Financial Data** | Encrypted stakes, streaks | Zama FHE |
| **Images** | Stored encrypted on XMTP/IPFS | Local encryption + optional FHE |

> **Zama limitation:** Currently supports Sepolia testnet.  
> **Workaround:** Perform FHE ops client-side or via a Sepolia-based microservice; Base contract only stores encrypted references (hashes).

---

## 🧭 Hackathon Context

**Event:** Blockchain Hackathon (Rome, Oct 17–19, 2025)  
**Duration:** 48 hours  
**Submission deadline:** Sunday 10:00 AM  
**Deliverables:**
- GitHub repo  
- 3-minute pre-recorded live demo  
- Optional slides  
- Live demo pitch

**Team Roles**
- **Alex:** Pitch, XMTP, Zama integration  
- **Elyes:** Smart Contracts, Zama, Base, ENS, ScaffoldETH  
- **Jeanne:** Frontend, Design, Pitch

---

## 🎯 MVP Objectives

- [x] Functional staking/slashing system
- [x] Base + ENS + XMTP integration
- [ ] Optional FHE integration (mock acceptable)
- [ ] Functional comments & post submission
- [ ] Working demo (frontend + contract interaction)

---

## 🏁 Hackathon Checkpoints

| Time | Goal |
|------|------|
| **T+2h** | Define incentive parameters (`s`, `f`, `R`, `T_window`) & privacy model |
| **T+8h** | Smart contract skeleton ready, deployed locally |
| **T+16h** | Frontend wallet connect + ENS + mock photo submission |
| **T+24h** | End-to-end staking + timestamp flow |
| **T+32h** | XMTP comments integrated |
| **T+40h** | Record demo video |
| **T+48h** | Submission + presentation |

---

## 🧭 Sponsor Alignment

| Sponsor | Integration | Value |
|----------|--------------|--------|
| **ENS** | Each user gets an ENS username | Social identity layer |
| **BuidlGuidl** | ScaffoldETH 2 kitstarter | Hackathon development scaffold |
| **Base** | Deployment network | Low-cost, fast, scalable L2 |
| **XMTP** | Encrypted chat/comments | Private P2P communication |
| **Zama** | FHE encryption | Privacy-preserving metadata & balances |

---

## 🔍 Conceptual Validation

The staking mechanism follows the incentive compatibility equation:
```
R + f*s ≥ B + C
```
where:
- `R` = reward share
- `f*s` = avoided penalty
- `B` = perceived benefit of delaying
- `C` = small cost of punctuality  
→ Users maximize utility by posting on time.

This ensures the mechanism is economically self-enforcing.

---

## 🧩 Future Vision (Post-hackathon)

- **Gamification:** Allow users to summon notifications or “freeze” friends once a week.
- **Progressive Slashing:** Penalty scales with repeated lateness.
- **Group Pools:** Collective staking for shared events.
- **Full Zama Integration:** On-chain FHE once Base supports it.
- **Mobile App:** Using React Native + Privy SDK.

---

## 🧾 Development Notes

- Package manager: Yarn 3.2.3  
- Node.js version: 18.x recommended  
- Foundry version: latest stable  
- Deploy network: Base testnet  
- Zama testnet: Sepolia (for FHE simulation)  

---

## 🧱 TODO Summary

- [ ] Finalize incentive parameters
- [ ] Implement staking/slashing contract
- [ ] Integrate XMTP messaging for comments
- [ ] Implement ENS registration flow
- [ ] Add encryption layer for images & metadata
- [ ] Build MVP frontend (3 main pages)
- [ ] Record 3-min demo and prepare slides

---

**Last updated:** 2025-10-17  
**Maintainers:** Alex, Elyes, Jeanne  
**Advisor AI:** GPT-5 / Claude / Hackathon Assist
