# Burn Wallet Minter Configuration Requirement

## Critical Finding

**YES, burn wallets MUST be configured as minters on the contract level before they can burn tokens.**

## Contract-Level Requirements

### Burn Function Requirements

The `burn()` function in the sGHS contract has the following modifiers:

```solidity
function burn(uint256 _amount)
    external
    whenNotPaused
    onlyMinters          // ⚠️ REQUIRES MINTER ROLE
    notBlacklisted(msg.sender)
{
    // ... burn logic
}
```

**Key Requirements:**
1. ✅ **`onlyMinters` modifier**: The caller **MUST** be a registered minter
2. ✅ **`notBlacklisted`**: The caller must not be blacklisted
3. ✅ **`whenNotPaused`**: Contract must not be paused
4. ✅ **Sufficient Balance**: The caller must have enough tokens to burn

### Minter Configuration

To configure a burn wallet as a minter, you need to call:

```solidity
function configureMinter(address minter, uint256 minterAllowedAmount)
    external
    whenNotPaused
    onlyMasterMinter    // ⚠️ ONLY MASTER MINTER CAN DO THIS
    returns (bool)
```

**Requirements:**
- Must be called by the `masterMinter` address
- `minterAllowedAmount` is for **minting** allowance (not relevant for burning)
- Once configured, the address can burn tokens it holds

## Current Implementation Gap

### ❌ **Missing Validation**

The current `TokenBurnService.burnTokens()` method does **NOT** check if the burn wallet is configured as a minter before attempting to burn:

```typescript
// Current implementation (MISSING MINTER CHECK):
async burnTokens(chainId: string, amount: number): Promise<BurnResult> {
  const contract = this.sghsContracts.get(chainId);
  const burnWallet = this.burnWallets.get(chainId);
  
  // ❌ No check if burnWallet.address is a minter
  const burnTx = await contract.burn(amountInSmallestUnit);
  // ...
}
```

**Result**: Burn transactions will **FAIL** if the wallet is not configured as a minter, but the error won't be clear.

### ❌ **No Automatic Configuration**

When adding a burn wallet via the admin dashboard, there's **NO automatic minter configuration**. The staff member must:

1. Add the burn wallet address to the database
2. **Manually** configure it as a minter on the contract (using master minter role)
3. Ensure the private key is in environment variables

## Solution: Add Minter Validation & Configuration

### Option 1: Validation Only (Recommended First Step)

Add validation to check if burn wallet is a minter before attempting to burn:

```typescript
// In TokenBurnService
async burnTokens(chainId: string, amount: number): Promise<BurnResult> {
  const contract = this.sghsContracts.get(chainId);
  const burnWallet = this.burnWallets.get(chainId);

  if (!contract || !burnWallet) {
    throw new NotFoundException(
      `Burn wallet not available for chain ${chainId}`,
    );
  }

  // ✅ NEW: Check if burn wallet is configured as minter
  const isMinter = await contract.isMinter(burnWallet.address);
  if (!isMinter) {
    throw new BadRequestException(
      `Burn wallet ${burnWallet.address} is not configured as a minter on chain ${chainId}. ` +
      `Please configure it as a minter using the master minter role before attempting to burn.`
    );
  }

  // ✅ NEW: Check if wallet is blacklisted
  const isBlacklisted = await contract.isBlacklisted(burnWallet.address);
  if (isBlacklisted) {
    throw new BadRequestException(
      `Burn wallet ${burnWallet.address} is blacklisted on chain ${chainId}. ` +
      `Cannot burn tokens from a blacklisted address.`
    );
  }

  // ... rest of burn logic
}
```

### Option 2: Automatic Configuration (Advanced)

Automatically configure burn wallets as minters when they're added:

```typescript
// In TokenBurnService.addBurnWallet()
async addBurnWallet(...) {
  // ... existing validation ...

  // After creating burn wallet record:
  const burnWallet = await this.prisma.burnWallet.create({...});

  // ✅ NEW: Configure as minter on contract
  try {
    await this.configureBurnWalletAsMinter(
      data.chainId,
      data.address,
    );
  } catch (error) {
    // Log error but don't fail - admin can configure manually
    this.logger.warn(
      `Failed to auto-configure burn wallet as minter: ${error.message}. ` +
      `Please configure manually using master minter role.`
    );
  }

  return { success: true, ... };
}

private async configureBurnWalletAsMinter(
  chainId: string,
  burnWalletAddress: string,
): Promise<void> {
  // Get master minter address (from config or env)
  const masterMinterAddress = process.env[`MASTER_MINTER_${chainId}`];
  if (!masterMinterAddress) {
    throw new Error(`Master minter not configured for chain ${chainId}`);
  }

  // Get master minter private key
  const masterMinterKey = process.env[`MASTER_MINTER_PRIVATE_KEY_${chainId}`];
  if (!masterMinterKey) {
    throw new Error(`Master minter private key not configured for chain ${chainId}`);
  }

  const chain = this.chainConfigService.getChain(chainId);
  const provider = new ethers.JsonRpcProvider(chain.rpcUrl);
  const masterMinterWallet = new ethers.Wallet(masterMinterKey, provider);

  const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
  const contract = new ethers.Contract(
    sghsConfig.contractAddress,
    [
      'function configureMinter(address minter, uint256 minterAllowedAmount) external returns (bool)',
      'function isMinter(address account) external view returns (bool)',
    ],
    masterMinterWallet,
  );

  // Check if already a minter
  const isAlreadyMinter = await contract.isMinter(burnWalletAddress);
  if (isAlreadyMinter) {
    this.logger.log(`Burn wallet ${burnWalletAddress} is already a minter`);
    return;
  }

  // Configure as minter (allowance = 0 since it's only for burning)
  const tx = await contract.configureMinter(burnWalletAddress, 0);
  await tx.wait();

  this.logger.log(
    `✅ Configured burn wallet ${burnWalletAddress} as minter on chain ${chainId}`
  );
}
```

## Setup Process

### Manual Setup (Current)

1. **Add Burn Wallet to Database** (via admin dashboard)
   - Chain ID
   - Wallet Address
   - Private key in `.env` file

2. **Configure as Minter on Contract** (manual step - **MISSING**)
   ```bash
   # Using Hardhat console or script
   npx hardhat console --network <network>
   
   const contract = await ethers.getContractAt("StableGhanaCedis", CONTRACT_ADDRESS);
   const masterMinter = await ethers.getSigner(MASTER_MINTER_ADDRESS);
   await contract.connect(masterMinter).configureMinter(BURN_WALLET_ADDRESS, 0);
   ```

3. **Verify Configuration**
   ```typescript
   const isMinter = await contract.isMinter(BURN_WALLET_ADDRESS);
   console.log("Is minter:", isMinter); // Should be true
   ```

### Recommended Setup Script

Create a script to configure burn wallets as minters:

```typescript
// scripts/configureBurnWalletMinter.ts
import { ethers } from 'hardhat';

async function main() {
  const CONTRACT_ADDRESS = process.env.SGHS_CONTRACT_ADDRESS!;
  const BURN_WALLET_ADDRESS = process.env.BURN_WALLET_ADDRESS!;
  const MASTER_MINTER_PRIVATE_KEY = process.env.MASTER_MINTER_PRIVATE_KEY!;
  const NETWORK = process.env.NETWORK || 'localhost';

  const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
  const masterMinter = new ethers.Wallet(MASTER_MINTER_PRIVATE_KEY, provider);

  const contract = await ethers.getContractAt(
    'StableGhanaCedis',
    CONTRACT_ADDRESS,
    masterMinter,
  );

  // Check if already minter
  const isMinter = await contract.isMinter(BURN_WALLET_ADDRESS);
  if (isMinter) {
    console.log('✅ Burn wallet is already a minter');
    return;
  }

  // Configure as minter (allowance = 0 for burn-only wallets)
  console.log(`Configuring ${BURN_WALLET_ADDRESS} as minter...`);
  const tx = await contract.configureMinter(BURN_WALLET_ADDRESS, 0);
  await tx.wait();

  console.log('✅ Burn wallet configured as minter!');
  console.log('Transaction hash:', tx.hash);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

## Environment Variables Needed

For automatic configuration, add:

```bash
# Master Minter Configuration (for each chain)
MASTER_MINTER_42161=0x...  # Master minter address for Arbitrum
MASTER_MINTER_PRIVATE_KEY_42161=0x...  # Master minter private key

MASTER_MINTER_84532=0x...  # Master minter address for Base Sepolia
MASTER_MINTER_PRIVATE_KEY_84532=0x...  # Master minter private key
```

## Error Messages

### Current Error (Unclear)
```
Failed to burn sGHS on blockchain: execution reverted: FiatToken: caller is not a minter
```

### Improved Error (With Validation)
```
Burn wallet 0x... is not configured as a minter on chain 42161. 
Please configure it as a minter using the master minter role before attempting to burn.
```

## Recommendations

### Immediate Actions

1. ✅ **Add Minter Validation** in `burnTokens()` method
   - Check `isMinter()` before attempting burn
   - Check `isBlacklisted()` before attempting burn
   - Provide clear error messages

2. ✅ **Update Admin Dashboard**
   - Add warning that burn wallet must be configured as minter
   - Add instructions on how to configure
   - Optionally add "Verify Minter Status" button

3. ✅ **Create Setup Script**
   - Script to configure burn wallets as minters
   - Include in deployment documentation

### Long-Term Improvements

4. ✅ **Automatic Configuration** (Optional)
   - Auto-configure when adding burn wallet
   - Requires master minter credentials in env vars
   - Fallback to manual if auto-config fails

5. ✅ **Minter Status Monitoring**
   - Periodic check of minter status
   - Alert if minter status changes
   - Dashboard showing minter status per chain

## Testing Checklist

- [ ] Verify burn wallet is minter before adding to database
- [ ] Test burn with non-minter wallet (should fail with clear error)
- [ ] Test burn with blacklisted wallet (should fail with clear error)
- [ ] Test burn with valid minter (should succeed)
- [ ] Verify minter status in admin dashboard
- [ ] Test automatic minter configuration (if implemented)

## Summary

**Answer**: YES, burn wallets MUST be configured as minters on the contract level. The current implementation does NOT check this, which will cause burn transactions to fail silently or with unclear errors.

**Action Required**: 
1. Add validation to check minter status before burning
2. Document the manual setup process
3. Consider automatic configuration for better UX

