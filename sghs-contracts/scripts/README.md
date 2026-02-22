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

### 3. Grant burn role (optional)

Grant burn ability to the address in `MAIN_ERC20_BURN_ADDRESS` (minter with 0 allowance, burn-only):

```bash
# Set in .env: MAIN_ERC20_BURN_ADDRESS, MASTER_MINTER_PRIVATE_KEY, and CONTRACT_ADDRESS (or SGHS_CONTRACT_*)
npx hardhat run scripts/grantBurnRole.ts --network bsc-testnet
```

**Using a different wallet for burning:** If your current burn address is also the proxy admin (e.g. deployer), the proxy blocks it from calling `burn()`. Use a separate wallet: set `MAIN_ERC20_BURN_ADDRESS` to the **new** wallet’s address in `.env`, run `grantBurnRole.ts` above, then set `MAIN_ERC20_BURN_ADDRESS` and `MAIN_ERC20_BURN_ADDRESS_PK` to that new wallet in the admin and client backends. Sweep/vault should point to this new address.

### 4. Verify Configuration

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
| `grantBurnRole.ts` | Grant burn-only role to MAIN_ERC20_BURN_ADDRESS | When using the main burn wallet from .env |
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
- **`grantBurnRole.ts`** - Grant burn ability to `MAIN_ERC20_BURN_ADDRESS` (minter with 0 allowance)
- **`verifyWallets.ts`** - Verify wallet configuration
- **`README-wallet-setup.md`** - Detailed setup guide

## For More Details

See **[README-wallet-setup.md](./README-wallet-setup.md)** for complete documentation.

