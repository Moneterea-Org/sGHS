# Wallet Setup Guide

This guide explains how to set up **separate mint and burn wallets** for the sGHS contract on each chain.

## Architecture Overview

Each chain requires **two separate wallets**:

1. **MINT WALLET** 🔷
   - **Purpose**: Mint new sGHS tokens when users deposit fiat
   - **Allowance**: High (e.g., 10,000,000 sGHS)
   - **Can Mint**: ✅ Yes
   - **Can Burn**: ✅ Yes (if it holds tokens)

2. **BURN WALLET** 🔶
   - **Purpose**: Burn sGHS tokens when users redeem for fiat
   - **Allowance**: 0 (burn-only)
   - **Can Mint**: ❌ No
   - **Can Burn**: ✅ Yes (if it holds tokens)

## Why Separate Wallets?

- **Security**: Isolation of minting and burning operations
- **Audit Trail**: Clear separation makes tracking easier
- **Risk Management**: Limits exposure if one wallet is compromised
- **Operational Clarity**: Different teams/processes can manage each wallet

## Setup Process

### Step 1: Deploy the Contract

Deploy the sGHS contract using the deployment script:

```bash
# For BSC Testnet
npm run deploy:bsc-testnet

# For Base Sepolia
npm run deploy:base-sepolia

# For Base Mainnet
npm run deploy:base

# For BSC Mainnet
npm run deploy:bsc
```

**Note**: The deployment script automatically configures Account 1 (platform wallet) as a minter. This is your **MINT WALLET**.

### Step 2: Configure Both Wallets

After deployment, run the setup script to configure both wallets:

```bash
# For BSC Testnet
CONTRACT_ADDRESS=0x48450BD5beDfa81eE01CE9C5B5eA078ECD4C0aAD \
MINT_WALLET=0x<your_mint_wallet_address> \
BURN_WALLET=0x79f41E312Adf15b731bFEC99675C5bE2A8A215C1 \
MINT_ALLOWANCE=1000000000 \
npx hardhat run scripts/setupWallets.ts --network bsc-testnet
```

Or use the npm script:

```bash
CONTRACT_ADDRESS=0x... \
MINT_WALLET=0x... \
BURN_WALLET=0x... \
npm run setup:wallets:bsc-testnet
```

### Step 3: Add to Environment Variables

Add the private keys to your `.env` file:

```env
# Mint Wallet (Account 1 from deployment)
MINT_WALLET_PRIVATE_KEY_97=<mint_wallet_private_key>

# Burn Wallet
BURN_WALLET_PRIVATE_KEY_97=<burn_wallet_private_key>
```

### Step 4: Update Database

Add both wallets to your database:

1. **Mint Wallet**: Add as a regular wallet (used for minting)
2. **Burn Wallet**: Add via the admin API as a burn wallet

## Scripts Reference

### Main Setup Script

**`scripts/setupWallets.ts`** - Configures both mint and burn wallets

```bash
CONTRACT_ADDRESS=<contract> \
MINT_WALLET=<mint_address> \
BURN_WALLET=<burn_address> \
MINT_ALLOWANCE=<allowance> \
npx hardhat run scripts/setupWallets.ts --network <network>
```

### NPM Scripts

Add these to `package.json`:

```json
{
  "scripts": {
    "setup:wallets:bsc-testnet": "hardhat run scripts/setupWallets.ts --network bsc-testnet",
    "setup:wallets:bsc": "hardhat run scripts/setupWallets.ts --network bsc",
    "setup:wallets:base-sepolia": "hardhat run scripts/setupWallets.ts --network base-sepolia",
    "setup:wallets:base": "hardhat run scripts/setupWallets.ts --network base"
  }
}
```

## Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `CONTRACT_ADDRESS` | sGHS contract address | `0x48450BD5beDfa81eE01CE9C5B5eA078ECD4C0aAD` |
| `MINT_WALLET` | Mint wallet address | `0x...` |
| `BURN_WALLET` | Burn wallet address | `0x79f41E312Adf15b731bFEC99675C5bE2A8A215C1` |
| `MINT_ALLOWANCE` | Mint allowance in sGHS (2 decimals) | `1000000000` (10M sGHS) |

## Verification

After running the setup script, verify the configuration:

```bash
# Check if wallets are configured as minters
npx hardhat run scripts/verifyWallets.ts --network bsc-testnet
```

Or manually check:

```javascript
const token = new ethers.Contract(CONTRACT_ADDRESS, abi, provider);

// Check mint wallet
const isMintMinter = await token.isMinter(MINT_WALLET);
const mintAllowance = await token.minterAllowance(MINT_WALLET);

// Check burn wallet
const isBurnMinter = await token.isMinter(BURN_WALLET);
const burnAllowance = await token.minterAllowance(BURN_WALLET);
```

## Troubleshooting

### Error: "Account is not the master minter"

**Solution**: Use the master minter's private key as `DEPLOYER_PRIVATE_KEY_ONE` in your `.env` file.

### Error: "Insufficient funds"

**Solution**: Ensure the master minter account has enough balance for gas fees.

### Error: "Contract address not found"

**Solution**: Make sure you've deployed the contract and have the correct address for the network.

## Best Practices

1. **Separate Keys**: Never use the same private key for mint and burn wallets
2. **Secure Storage**: Store private keys securely (use hardware wallets for mainnet)
3. **Regular Audits**: Periodically verify wallet configurations
4. **Monitoring**: Set up alerts for mint and burn operations
5. **Backup**: Keep secure backups of all wallet private keys

## Network-Specific Notes

### BSC Testnet (Chain 97)
- RPC: `https://data-seed-prebsc-1-s1.binance.org:8545`
- Explorer: `https://testnet.bscscan.com`

### Base Sepolia (Chain 84532)
- RPC: `https://sepolia.base.org`
- Explorer: `https://sepolia.basescan.org`

### Base Mainnet (Chain 8453)
- RPC: `https://mainnet.base.org`
- Explorer: `https://basescan.org`

### BSC Mainnet (Chain 56)
- RPC: `https://bsc-dataseed1.binance.org`
- Explorer: `https://bscscan.com`

