# Scripts Directory

This directory contains scripts for deploying and configuring the sGHS contract.

## Quick Start

### 1. Deploy Contract

```bash
# Deploy to BSC Testnet
npm run deploy:bsc-testnet
```

This will:
- Deploy the sGHS contract
- Configure Account 1 as the **MINT WALLET** (with mint allowance)

### 2. Setup Wallets

After deployment, configure both wallets:

```bash
CONTRACT_ADDRESS=0x48450BD5beDfa81eE01CE9C5B5eA078ECD4C0aAD \
MINT_WALLET=0x<your_mint_wallet> \
BURN_WALLET=0x79f41E312Adf15b731bFEC99675C5bE2A8A215C1 \
MINT_ALLOWANCE=1000000000 \
npm run setup:wallets:bsc-testnet
```

This will:
- Configure **MINT WALLET** (can mint new tokens)
- Configure **BURN WALLET** (can only burn tokens)

### 3. Verify Configuration

```bash
CONTRACT_ADDRESS=0x... \
MINT_WALLET=0x... \
BURN_WALLET=0x... \
npx hardhat run scripts/verifyWallets.ts --network bsc-testnet
```

## Scripts Overview

| Script | Purpose | When to Use |
|--------|---------|-------------|
| `setupWallets.ts` | Configure mint & burn wallets | After deployment |
| `verifyWallets.ts` | Verify wallet configuration | Anytime to check status |

## Architecture

```
┌─────────────────────────────────────────┐
│         sGHS Contract                   │
│                                         │
│  ┌──────────────┐  ┌──────────────┐   │
│  │ MINT WALLET  │  │ BURN WALLET  │   │
│  │              │  │              │   │
│  │ Allowance:   │  │ Allowance:   │   │
│  │ 10M sGHS     │  │ 0 sGHS       │   │
│  │              │  │              │   │
│  │ ✅ Can Mint  │  │ ❌ Can't Mint│   │
│  │ ✅ Can Burn  │  │ ✅ Can Burn  │   │
│  └──────────────┘  └──────────────┘   │
└─────────────────────────────────────────┘
```

## Files

- **`setupWallets.ts`** - Main script to configure both wallets
- **`verifyWallets.ts`** - Verify wallet configuration
- **`README-wallet-setup.md`** - Detailed setup guide

## For More Details

See **[README-wallet-setup.md](./README-wallet-setup.md)** for complete documentation.

