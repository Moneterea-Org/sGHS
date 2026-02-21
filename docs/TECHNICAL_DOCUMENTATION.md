# sGHS Technical Documentation
**Stable Ghana Cedis Stablecoin - Architecture and Infrastructure**

Version: 1.0
Date: January 2026
Organization: Moneterea Limited

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Circle USDC Heritage](#circle-usdc-heritage)
3. [Smart Contract Architecture](#smart-contract-architecture)
4. [Backend Infrastructure](#backend-infrastructure)
5. [Minting and Burning System](#minting-and-burning-system)
6. [Wallet Roles and Responsibilities](#wallet-roles-and-responsibilities)
7. [Deployment Process](#deployment-process)
8. [Security Features](#security-features)
9. [Integration with Frontend and Admin](#integration-with-frontend-and-admin)
10. [Glossary](#glossary)

---

## Executive Summary

The Stable Ghana Cedis (sGHS) is a digital stablecoin pegged 1:1 to the Ghana Cedis (GHS). The project is built on proven, battle-tested technology from Circle's USDC smart contract implementation.

### Key Facts

- **Token Standard**: ERC-20 compliant
- **Decimals**: 2 (matching traditional currency)
- **Architecture**: Upgradeable proxy pattern
- **Base Code**: Circle's FiatToken V2.2
- **License**: Apache 2.0
- **Supported Chains**: Arbitrum, Base, BSC (Binance Smart Chain)

### What This Means

Think of sGHS as digital cash that lives on the blockchain. Just like mobile money, users can send and receive sGHS, but instead of being controlled by one company, it runs on public blockchain networks. The technical foundation is borrowed from Circle (the company behind USDC, a $30+ billion stablecoin), which means we inherited years of security testing and real-world usage.

---

## Circle USDC Heritage

### Why We Chose Circle's Code

Circle developed USDC (USD Coin), one of the most trusted and widely-used stablecoins in the world. Rather than building from scratch, we adopted their proven architecture for several reasons:

1. **Security**: Circle's contracts have been audited multiple times and handle billions of dollars
2. **Regulatory Compliance**: Built with regulatory requirements in mind
3. **Upgradeability**: Can add new features without disrupting existing tokens
4. **Industry Standard**: Compatible with all major wallets and exchanges

### What We Inherited

The sGHS smart contract inherits from Circle's FiatTokenV2_2, which includes:

**From Version 1 (Base Features)**:
- Basic ERC-20 functions (transfer, approve, balance checking)
- Minting system with allowances
- Burning capability
- Pause/unpause emergency mechanism
- Blacklist system for regulatory compliance
- Owner controls

**From Version 1.1 (Rescuable)**:
- Ability to recover other tokens accidentally sent to the contract

**From Version 2 (Advanced Features)**:
- EIP-2612: Gasless approvals using signatures
- EIP-3009: Transfer with authorization (meta-transactions)
- Improved allowance management

**From Version 2.1**:
- Enhanced versioning system

**From Version 2.2 (Latest)**:
- Gas-optimized blacklist storage
- Enhanced security checks
- Flexible signature support (EOA and smart contract wallets)

### Inheritance Chain

```
StableGhanaCedis
    └── FiatTokenV2_2
        └── FiatTokenV2_1
            └── FiatTokenV2
                └── FiatTokenV1_1
                    └── FiatTokenV1
                        └── AbstractFiatTokenV1
```

### Code Attribution

Every contract file includes proper copyright notices:
- Copyright 2023 Circle Internet Group, Inc. (original code)
- Copyright 2025 Moneterea Limited (our implementation)
- Licensed under Apache License 2.0

---

## Smart Contract Architecture

### Core Components

The sGHS system consists of several smart contracts working together:

#### 1. StableGhanaCedis.sol (Main Contract)

Location: `sghs-contracts/contracts/StableGhanaCedis.sol`

This is our main contract. It is a thin wrapper around Circle's FiatTokenV2_2.

```solidity
contract StableGhanaCedis is FiatTokenV2_2 {
    // All functionality inherited from FiatTokenV2_2
}
```

**What This Means**: We did not modify the core logic. We use Circle's code as-is to maintain security and reliability.

#### 2. Proxy Pattern (Upgradeability)

The token uses a proxy pattern, which means:

**Implementation Contract**: Contains all the logic (the actual StableGhanaCedis code)
**Proxy Contract**: Holds all the data (balances, allowances, etc.)

**Why This Matters**:
- We can fix bugs or add features by deploying a new implementation
- User balances and approvals remain untouched
- The token address never changes

**Analogy**: Think of the implementation as the phone's operating system (can be updated) and the proxy as your phone number and contacts (never change).

#### 3. Key Contract Files

| Contract | Purpose |
|----------|---------|
| `StableGhanaCedis.sol` | Main token contract |
| `FiatTokenProxy.sol` | Proxy that delegates to implementation |
| `FiatTokenV1.sol` | Base token functionality |
| `FiatTokenV2_2.sol` | Latest version with all features |
| `Pausable.sol` | Emergency pause mechanism |
| `Blacklistable.sol` | Regulatory compliance controls |
| `Ownable.sol` | Access control for admin functions |

### Storage Model

The contract uses an optimized storage model:

**balanceAndBlacklistStates**: A single 256-bit number that stores both:
- Bit 255 (highest bit): Blacklist status (1 = blacklisted, 0 = not blacklisted)
- Bits 0-254: Token balance

**Why This Design**: Saves gas costs by packing two pieces of information into one storage slot.

---

## Backend Infrastructure

The sGHS project has two backend services:

### 1. Client Backend

Location: `client/backend/`

**Purpose**: Serves end users (individuals and businesses)

**Key Services**:

#### Token Mint Service
Location: `client/backend/src/token-mint/token-mint.service.ts`

**Responsibilities**:
- Mint sGHS tokens to user wallets
- Burn sGHS tokens during redemption
- Check minter allowances
- Monitor gas balances

**How It Works**:
1. User requests to buy sGHS (via fiat deposit)
2. Backend verifies user and checks minter allowance
3. Platform wallet mints tokens to user's blockchain address
4. Transaction is recorded in database
5. User receives sGHS in their wallet

**Key Configuration**:
- `PLATFORM_WALLET_PRIVATE_KEY`: The EOA that performs minting

#### Token Configuration Service
Location: `client/backend/src/blockchain-config/token-config.service.ts`

**Responsibilities**:
- Load sGHS contract addresses from database
- Provide contract addresses to other services
- Track which chains have sGHS deployed

**How It Works**:
1. On startup, loads contract addresses from `smart_contracts` table
2. Stores them in memory for fast access
3. Other services query this service for contract addresses

### 2. Admin Backend

Location: `admin/backend/`

**Purpose**: Manages platform operations and monitoring

**Key Services**:

#### Token Burn Service
Location: `admin/backend/src/blockchain-config/token-burn.service.ts`

**Responsibilities**:
- Monitor burn wallets on each chain
- Track burn wallet balances and private keys
- Support redemption operations

### Database Schema

Both backends connect to the same PostgreSQL database:

**Key Tables**:

```
smart_contracts
├── id (string)
├── chainId (string)
├── contractAddress (string)
├── contractType (string)
├── abi (JSON)
├── isActive (boolean)
└── deployedAt (datetime)

blockchain_settings
├── chainId (string, primary key)
├── chainName (string)
├── rpcUrl (string)
├── isActive (boolean)
└── gasSettings (JSON)

burn_wallet (one per chain)
├── chainId (string, primary key)
├── walletAddress (string)
├── encryptedPrivateKey (string, optional)
└── balance (decimal)
```

**Configuration Flow**:
1. Admin configures blockchain settings via frontend
2. Data stored in `blockchain_settings` table
3. Admin deploys sGHS contract to chain
4. Contract address stored in `smart_contracts` table
5. Backend services read from database on startup
6. Platform wallet is configured as minter via smart contract

---

## Minting and Burning System

### Minting Flow

**Step 1: User Deposit**
- User deposits GHS via mobile money or bank transfer
- Fiat account balance increases in database

**Step 2: Minting Request**
- User requests to convert GHS to sGHS
- Frontend calls client backend API

**Step 3: Backend Processing**
```
1. Validate user exists and is not blacklisted
2. Check if platform wallet is authorized minter
3. Check platform wallet has sufficient allowance
4. Check recipient address is not blacklisted
5. Calculate amount (GHS 100.00 = 10000 smallest units)
6. Execute mint transaction on blockchain
7. Wait for transaction confirmation
8. Update database records
9. Create audit log
```

**Step 4: Confirmation**
- User receives sGHS in their wallet
- Transaction hash recorded
- Balance updated in wallet

### Burning Flow

**Step 1: User Redemption Request**
- User requests to convert sGHS back to GHS
- Specifies amount and fiat account

**Step 2: Token Transfer**
- User transfers sGHS to burn wallet on specific chain

**Step 3: Backend Monitoring**
- Burn wallet service detects incoming transfer
- Creates redemption record

**Step 4: Processing**
```
1. Verify tokens received in burn wallet
2. Burn tokens from burn wallet
3. Credit user's fiat account
4. Process mobile money/bank payout
5. Update redemption status
```

### Allowance System

**Master Minter**: Can configure who can mint and how much
**Minter**: Can mint up to their allowance
**Allowance**: Maximum amount a minter can create

**Example**:
```
Master Minter sets Platform Wallet allowance = 10,000,000 sGHS
Platform Wallet mints 100 sGHS to User A
Remaining allowance = 9,999,900 sGHS
```

**When Allowance Runs Low**:
- System logs warnings at different thresholds
- Master Minter must call `configureMinter()` to increase allowance
- Critical threshold: 1,000 sGHS (triggers alerts)

---

## Wallet Roles and Responsibilities

### 1. Deployer Wallet

**Role**: Deploys the smart contract
**Environment Variable**: `DEPLOYER_PRIVATE_KEY`
**Used During**: Initial deployment only
**Permissions After Deployment**: None (can be discarded)

**Analogy**: Like a construction company that builds a building but doesn't own it.

### 2. Master Minter

**Role**: Controls who can mint tokens and how much
**Environment Variable**: `MASTER_MINTER_PRIVATE_KEY`
**Used For**: Administrative minting operations
**Key Functions**:
- `configureMinter(address, amount)`: Grant minting rights
- `removeMinter(address)`: Revoke minting rights
- Can be transferred to another address

**Analogy**: Like a central bank governor who authorizes which banks can print money.

**Important**: Can be a multisig for extra security, but all operations require manual approval.

### 3. Platform Wallet (Minter)

**Role**: Automated minting for user requests
**Environment Variable**: `PLATFORM_WALLET_PRIVATE_KEY`
**Used For**: Real-time token minting
**Key Functions**:
- `mint(address to, uint256 amount)`: Create new tokens
- Must be configured by master minter first
- Has a spending allowance (like a credit limit)

**Analogy**: Like an ATM machine - automated, fast, but has a daily limit set by the bank.

**Critical Requirement**: MUST be an EOA (regular wallet), not a multisig, because it needs to execute transactions instantly without human approval.

### 4. Burn Wallet (One Per Chain)

**Role**: Receives tokens for redemption
**Database Storage**: `burn_wallet` table
**Used For**: Token burning during redemptions
**Key Functions**:
- Receives sGHS from users
- Backend burns tokens using `burnFrom()`

**Analogy**: Like a shredder machine where old currency is destroyed.

### 5. Owner

**Role**: Ultimate administrative control
**Can Execute**:
- Update master minter
- Update pauser
- Update blacklister
- Transfer ownership

**Analogy**: Board of directors with veto power.

### 6. Pauser

**Role**: Emergency stop capability
**Can Execute**:
- `pause()`: Freeze all transfers and minting
- `unpause()`: Resume normal operations

**Use Cases**: Security incidents, regulatory requirements, critical bugs.

### 7. Blacklister

**Role**: Regulatory compliance
**Can Execute**:
- `blacklist(address)`: Block an address
- `unBlacklist(address)`: Remove block

**Effect**: Blacklisted addresses cannot send, receive, or mint tokens.

### 8. Proxy Admin

**Role**: Contract upgrade authority
**Can Execute**:
- Point proxy to new implementation
- Cannot call token functions

**Security**: Should be a multisig or timelock for production.

---

## Deployment Process

### Prerequisites

**Environment Setup**:
```
DEPLOYER_PRIVATE_KEY=<eoa-private-key>
MASTER_MINTER_PRIVATE_KEY=<eoa-private-key>
ALCHEMY_API_KEY=<api-key>
```

**Network Configuration**: hardhat.config.ts contains:
- RPC endpoints for each chain
- Gas price settings
- Account configuration

### Deployment Steps

**Step 1: Deploy SignatureChecker Library**
- Helper library for signature validation
- Deployed once, used by implementation

**Step 2: Deploy Implementation Contract**
- Deploys StableGhanaCedis with library link
- Contains all token logic
- Not directly usable (needs proxy)

**Step 3: Deploy Proxy Contract**
- Deploys FiatTokenProxy pointing to implementation
- Becomes the official token address
- Deployed by Proxy Admin (Account 0)

**Step 4: Initialize Token**
```solidity
initialize(
    "Ghana Cedis Stablecoin", // name
    "sGHS",                   // symbol
    "GHS",                    // currency
    2,                        // decimals
    masterMinter,             // master minter address
    pauser,                   // pauser address
    blacklister,              // blacklister address
    owner                     // owner address
)
```

**Step 5: Configure Platform Wallet as Minter**
```solidity
configureMinter(
    platformWallet,  // the minter address
    1000000000      // 10M sGHS allowance (with 2 decimals)
)
```

**Step 6: Record Contract Address**
- Copy deployed proxy address
- Store in database `smart_contracts` table
- Update admin frontend blockchain settings
- Backend services load address on startup

### Post-Deployment

**Verification**:
1. Verify contract on block explorer (Etherscan, Arbiscan, etc.)
2. Test minting to test address
3. Test burning
4. Test pause/unpause
5. Verify allowances

**Database Configuration**:
1. Insert record into `blockchain_settings`
2. Insert record into `smart_contracts`
3. Restart backend services to load new config
4. Verify through admin dashboard

---

## Security Features

### 1. Pause Mechanism

**Purpose**: Emergency stop button
**Controlled By**: Pauser role
**Effect When Paused**:
- No transfers
- No minting
- No burning
- No approvals

**Use Cases**:
- Security breach detected
- Smart contract bug discovered
- Regulatory requirement
- Coordinated attack

**How To Use**:
```solidity
// Emergency: Freeze all activity
pause()

// After fix: Resume operations
unpause()
```

### 2. Blacklist System

**Purpose**: Regulatory compliance and fraud prevention
**Controlled By**: Blacklister role
**Effect**:
- Blacklisted addresses cannot send tokens
- Blacklisted addresses cannot receive tokens
- Blacklisted addresses cannot mint or burn
- Existing balance is frozen

**Use Cases**:
- Court orders
- Fraud detection
- Regulatory sanctions
- Compromised addresses

**Gas Optimization**:
- Blacklist status stored in highest bit of balance
- Single storage slot holds both balance and blacklist flag
- Cheaper to check and update

### 3. Upgradeability

**Purpose**: Fix bugs and add features without migration
**How It Works**:
- Proxy holds all data (balances, allowances)
- Implementation holds all logic
- Proxy delegates all calls to implementation
- Can point proxy to new implementation

**Upgrade Process**:
1. Deploy new implementation contract
2. Test extensively on testnet
3. Proxy admin calls `upgradeTo(newImplementation)`
4. All future calls use new logic
5. All balances and data preserved

**Safety**:
- Only proxy admin can upgrade
- Should use timelock or multisig
- Storage layout must match (cannot reorder variables)

### 4. Access Control

**Role-Based Permissions**:
| Role | Powers |
|------|--------|
| Owner | Update all roles, ultimate control |
| Master Minter | Configure minters and allowances |
| Minter | Mint within allowance |
| Pauser | Pause/unpause contract |
| Blacklister | Add/remove addresses from blacklist |
| Proxy Admin | Upgrade contract implementation |

**Separation of Duties**: Different roles prevent single point of failure.

### 5. Allowance Limits

**Purpose**: Limit damage from compromised minter
**How It Works**:
- Each minter has maximum they can create
- Minting reduces allowance
- Master minter must replenish allowance
- Cannot mint more than allowance

**Example**:
```
Platform Wallet allowance: 10M sGHS
Even if private key stolen, attacker can only mint 10M
Master minter can remove minter status to stop further minting
```

---

## Integration with Frontend and Admin

### Frontend Application

Location: `admin/frontend/`

**Blockchain Settings Page**:
- Configure supported chains
- View chain status (active/inactive)
- Set RPC endpoints
- Configure gas settings

**Smart Contract Management**:
- Deploy contracts via deployment scripts
- Enter deployed contract addresses
- Upload contract ABIs
- Activate/deactivate contracts per chain

**Wallet Management**:
- Configure burn wallets per chain
- Monitor wallet balances
- View wallet addresses (private keys never displayed)

**Access Control**:
- Role-based permissions via RBAC
- Staff can only access authorized features
- Audit logs for all actions

### Data Flow

**Contract Address Loading**:
```
1. Admin enters contract address in frontend
2. Stored in PostgreSQL database
3. Backend reads on startup
4. Cached in memory for fast access
5. Used for all blockchain interactions
```

**Minting Flow**:
```
User (Frontend)
  → Client Backend API
    → Token Mint Service
      → Blockchain (via Platform Wallet)
        → sGHS Contract
          → Mint Event
            → Update Database
              → Audit Log
```

**Configuration Changes**:
```
Admin (Frontend)
  → Admin Backend API
    → Database Update
      → Services Refresh
        → New Config Active
```

---

## Glossary

### Blockchain Terms

**EOA (Externally Owned Account)**: A regular wallet controlled by a private key. Can send transactions.

**Smart Contract**: Code that runs on the blockchain. Cannot send transactions on its own.

**Multisig Wallet**: A smart contract wallet that requires multiple signatures to execute. Good for security but cannot deploy contracts.

**Proxy Pattern**: Design where one contract (proxy) delegates to another (implementation) to enable upgrades.

**Gas**: Fee paid to execute transactions on blockchain, paid in native currency (ETH, BNB, etc.).

**ABI (Application Binary Interface)**: JSON description of contract functions, needed to interact with contracts.

**RPC (Remote Procedure Call)**: Endpoint to send requests to blockchain nodes.

**Testnet**: Test blockchain where tokens have no value, used for testing.

**Mainnet**: Production blockchain where tokens have real value.

### Token Terms

**ERC-20**: Standard interface for fungible tokens on Ethereum and compatible chains.

**Decimals**: Number of decimal places a token supports. sGHS uses 2 (like cents).

**Smallest Unit**: Indivisible unit of token. For sGHS: 1 smallest unit = GHS 0.01.

**Total Supply**: Total amount of tokens in existence.

**Allowance**: Permission for one address to spend tokens on behalf of another.

**Mint**: Create new tokens, increasing total supply.

**Burn**: Destroy tokens, decreasing total supply.

### Role Terms

**Owner**: Ultimate administrator of the contract.

**Master Minter**: Can authorize other addresses to mint tokens.

**Minter**: Can create new tokens within their allowance.

**Pauser**: Can freeze all token activity in emergency.

**Blacklister**: Can block addresses for regulatory compliance.

**Proxy Admin**: Can upgrade the contract implementation.

### System Terms

**Platform Wallet**: The automated wallet that mints tokens for users.

**Burn Wallet**: Wallet that receives tokens to be destroyed during redemption.

**Fiat Account**: Traditional currency balance in database (not on blockchain).

**Redemption**: Converting sGHS back to GHS.

**Allowance**: Maximum amount a minter can create before needing replenishment.

---

## Support and Maintenance

### Monitoring

**Key Metrics**:
- Platform wallet gas balance (each chain)
- Platform wallet minter allowance
- Burn wallet balances
- Total supply per chain
- Daily minting volume
- Redemption processing time

**Alerts**:
- Low gas balance (< 0.1 native token)
- Low minting allowance (< 1,000 sGHS)
- Failed transactions
- Unusual activity patterns

### Common Operations

**Increase Minter Allowance**:
1. Connect as Master Minter
2. Call `configureMinter(platformWallet, newAllowance)`
3. Verify new allowance updated

**Emergency Pause**:
1. Connect as Pauser
2. Call `pause()`
3. Investigate issue
4. Call `unpause()` when resolved

**Blacklist Address**:
1. Connect as Blacklister
2. Call `blacklist(address)`
3. Record reason in audit log

**Contract Upgrade** (Advanced):
1. Develop and test new implementation
2. Deploy new implementation
3. Proxy admin calls `upgradeTo(newImplementation)`
4. Verify upgrade successful

---

**Document Version**: 1.0
**Last Updated**: January 2026
**Maintained By**: Moneterea Technical Team

For questions or clarifications, contact the development team.
