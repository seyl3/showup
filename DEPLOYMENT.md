# ShowUp Deployment Guide - Base Sepolia

## Prerequisites

1. **Foundry installed**
   ```bash
   curl -L https://foundry.paradigm.xyz | bash
   foundryup
   ```

2. **Base Sepolia ETH**
   - Get from: https://portal.cdp.coinbase.com/products/faucet
   - Or: https://www.alchemy.com/faucets/base-sepolia

3. **Basescan API Key** (optional, for verification)
   - Get from: https://basescan.org/myapikey

## Step 1: Set Up Wallet

### Option A: Using Foundry Keystore (Recommended)

```bash
cd foundry

# Import your private key as a keystore
cast wallet import deployer --interactive
# Enter your private key when prompted
# Set a password

# List keystores to verify
cast wallet list
```

### Option B: Using Private Key Directly

Create `foundry/.env`:
```bash
PRIVATE_KEY=your_private_key_here_without_0x_prefix
```

## Step 2: Configure Environment

Create/update `foundry/.env`:
```bash
# For Basescan verification (optional)
BASESCAN_API_KEY=your_basescan_api_key_here
```

## Step 3: Deploy Contract

### Using Keystore (Option A):

```bash
cd foundry

forge script script/DeployShowUpStaking.s.sol:DeployShowUpStaking \
  --rpc-url baseSepolia \
  --account deployer \
  --sender YOUR_DEPLOYER_ADDRESS \
  --broadcast \
  --verify \
  -vvvv
```

### Using Private Key (Option B):

```bash
cd foundry

forge script script/DeployShowUpStaking.s.sol:DeployShowUpStaking \
  --rpc-url baseSepolia \
  --private-key $PRIVATE_KEY \
  --broadcast \
  --verify \
  -vvvv
```

### Without Verification:

```bash
forge script script/DeployShowUpStaking.s.sol:DeployShowUpStaking \
  --rpc-url baseSepolia \
  --account deployer \
  --sender YOUR_DEPLOYER_ADDRESS \
  --broadcast \
  -vvvv
```

## Step 4: Save Contract Address

After successful deployment, you'll see:
```
ShowUpStaking deployed at: 0x1234...5678
Owner: 0xabcd...efgh
Stake Amount: 10000000000000000
Slashing Fraction: 30 %
Submission Window: 120 seconds
```

**Copy the contract address: `0x1234...5678`**

## Step 5: Update Frontend

Update the contract address in `/contracts/showup.ts`:

```typescript
export const SHOWUP_CONTRACT_ADDRESS = "0xYOUR_DEPLOYED_ADDRESS" as const;
export const SUPPORTED_CHAIN_ID = 84532; // Base Sepolia
```

## Step 6: Verify Contract (if not done automatically)

If verification failed during deployment:

```bash
forge verify-contract \
  0xYOUR_CONTRACT_ADDRESS \
  ShowUpStaking \
  --chain-id 84532 \
  --constructor-args $(cast abi-encode "constructor(address)" YOUR_DEPLOYER_ADDRESS) \
  --watch
```

## Deployment Checklist

- [ ] Have Base Sepolia ETH in deployer wallet
- [ ] Foundry is installed and updated
- [ ] Keystore created or private key ready
- [ ] Environment variables configured
- [ ] Contract deployed successfully
- [ ] Contract address saved
- [ ] Contract verified on Basescan
- [ ] Frontend updated with new address
- [ ] Tested creating a group

## Testing After Deployment

1. **Start the dev server**:
   ```bash
   npm run dev
   ```

2. **Connect wallet** to Base Sepolia

3. **Create a group**:
   - Go to `/dashboard`
   - Click "Create New Group"
   - Enter group name and stake amount
   - Confirm transaction

4. **Verify on Basescan**:
   - Visit: `https://sepolia.basescan.org/address/YOUR_CONTRACT_ADDRESS`
   - Check the transaction history

## Troubleshooting

### "Insufficient funds"
- Make sure you have enough Base Sepolia ETH
- Get more from faucets

### "Nonce too low/high"
- Reset your wallet nonce in MetaMask: Settings > Advanced > Clear activity tab data

### "Verification failed"
- Verify manually using the command above
- Check your Basescan API key is correct

### "Contract not found"
- Wait a few seconds for block confirmation
- Check the transaction on Basescan

## Useful Commands

```bash
# Check deployer balance
cast balance YOUR_ADDRESS --rpc-url baseSepolia

# Check contract code
cast code YOUR_CONTRACT_ADDRESS --rpc-url baseSepolia

# Call view function
cast call YOUR_CONTRACT_ADDRESS "getTotalGroups()" --rpc-url baseSepolia

# Check gas price
cast gas-price --rpc-url baseSepolia
```

## Network Details

- **Network**: Base Sepolia
- **Chain ID**: 84532
- **RPC URL**: https://sepolia.base.org
- **Explorer**: https://sepolia.basescan.org
- **Faucet**: https://portal.cdp.coinbase.com/products/faucet
