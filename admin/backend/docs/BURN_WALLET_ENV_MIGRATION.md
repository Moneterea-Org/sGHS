# Burn Wallet Private Key Migration to Environment Variables

## Overview

This document describes the migration from storing encrypted private keys in the database to storing them in environment variables.

## Changes Made

### 1. Database Schema Changes

**Removed Fields:**
- `encryptedPrivateKey` (String)
- `keyVersion` (Int)

**Result:**
- Private keys are no longer stored in the database
- Reduced database security risk
- Simpler schema

### 2. Environment Variable Format

Private keys should be stored in `.env` files using the following format:

```bash
# Format: BURN_WALLET_PRIVATE_KEY_{CHAIN_ID}
BURN_WALLET_PRIVATE_KEY_42161=0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890
BURN_WALLET_PRIVATE_KEY_84532=0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef

# Alternative format using chain name (fallback):
# BURN_WALLET_PRIVATE_KEY_ARBITRUM_ONE=0x...
# BURN_WALLET_PRIVATE_KEY_BASE=0x...
```

**Priority:**
1. First tries: `BURN_WALLET_PRIVATE_KEY_{CHAIN_ID}`
2. Fallback: `BURN_WALLET_PRIVATE_KEY_{CHAIN_NAME}` (uppercase, spaces replaced with underscores)

### 3. Service Changes

**TokenBurnService:**
- Removed `encryptPrivateKey()` method
- Removed `decryptPrivateKey()` method
- Removed `getEncryptionKey()` method
- Added `getPrivateKeyFromEnv()` method to read from environment variables

**addBurnWallet():**
- No longer stores private key in database
- Validates that private key exists in environment variable
- Verifies that env private key matches provided address

### 4. DTO Changes

**AddBurnWalletDto:**
- `privateKey` field is now optional
- Used only for validation (to verify it matches the address)
- Actual private key must be in `.env` file

## Migration Steps

### Step 1: Update Environment Variables

Add private keys to your `.env` file:

```bash
# Get chain IDs from your ChainConfiguration
# Example for Arbitrum One (chainId: 42161):
BURN_WALLET_PRIVATE_KEY_42161=0xYOUR_PRIVATE_KEY_HERE

# Example for Base (chainId: 84532):
BURN_WALLET_PRIVATE_KEY_84532=0xYOUR_PRIVATE_KEY_HERE
```

### Step 2: Run Database Migration

```bash
cd shared-database
npm run prisma:migrate dev --name remove_burn_wallet_private_keys
```

This will:
- Remove `encryptedPrivateKey` column
- Remove `keyVersion` column
- Keep all other data intact

### Step 3: Verify Existing Burn Wallets

After migration, verify that existing burn wallets can still be initialized:

1. Check that environment variables are set correctly
2. Restart the application
3. Verify burn wallets initialize successfully
4. Test a burn operation

### Step 4: Update Deployment Configuration

**For each environment (dev, staging, production):**

1. **Add to `.env` files:**
   ```bash
   BURN_WALLET_PRIVATE_KEY_{CHAIN_ID}=0x...
   ```

2. **For Docker/Kubernetes:**
   - Add as environment variables in deployment config
   - Use secrets management (AWS Secrets Manager, HashiCorp Vault, etc.)

3. **For CI/CD:**
   - Store as encrypted secrets in your CI/CD platform
   - Inject during deployment

## Security Considerations

### ✅ **Benefits**

1. **No Database Storage**: Private keys never touch the database
2. **Simpler Security Model**: No encryption/decryption complexity
3. **Easier Rotation**: Just update `.env` file
4. **Reduced Attack Surface**: Database compromise doesn't expose keys

### ⚠️ **Risks & Mitigations**

1. **Environment Variable Exposure**
   - **Risk**: Keys in `.env` files, logs, or process environment
   - **Mitigation**: 
     - Never commit `.env` files to version control
     - Use `.env.example` with placeholder values
     - Use secret management services in production
     - Avoid logging environment variables

2. **Access Control**
   - **Risk**: Anyone with server access can read `.env` files
   - **Mitigation**:
     - Restrict file permissions (chmod 600)
     - Use secret management services
     - Implement proper access controls

3. **Backup Exposure**
   - **Risk**: `.env` files in backups
   - **Mitigation**:
     - Exclude `.env` from backups
     - Encrypt backups separately
     - Use secret management services

## Best Practices

### Development

1. **Use `.env.example`:**
   ```bash
   # .env.example
   BURN_WALLET_PRIVATE_KEY_42161=0x0000000000000000000000000000000000000000000000000000000000000000
   BURN_WALLET_PRIVATE_KEY_84532=0x0000000000000000000000000000000000000000000000000000000000000000
   ```

2. **Never commit `.env` files:**
   ```gitignore
   .env
   .env.local
   .env.*.local
   ```

### Production

1. **Use Secret Management:**
   - AWS Secrets Manager
   - HashiCorp Vault
   - Azure Key Vault
   - Google Secret Manager

2. **Restrict Access:**
   - Only authorized personnel can access secrets
   - Use IAM/role-based access control
   - Audit all secret access

3. **Rotate Keys Regularly:**
   - Update environment variables
   - Restart application
   - Verify functionality

## Rollback Plan

If you need to rollback:

1. **Restore Database Schema:**
   ```sql
   ALTER TABLE burn_wallets 
   ADD COLUMN encryptedPrivateKey TEXT NOT NULL DEFAULT '',
   ADD COLUMN keyVersion INTEGER NOT NULL DEFAULT 1;
   ```

2. **Re-encrypt and Store Keys:**
   - Re-implement encryption methods
   - Encrypt keys and store in database
   - Update service to use database storage

3. **Remove Environment Variables:**
   - Remove from `.env` files
   - Update deployment configs

## Testing Checklist

- [ ] Environment variables are set correctly
- [ ] Burn wallets initialize on application start
- [ ] `addBurnWallet()` validates env private key
- [ ] Burn operations work correctly
- [ ] Error messages are clear when keys are missing
- [ ] Fallback to chain name works (if needed)
- [ ] Database migration completes successfully
- [ ] No references to `encryptedPrivateKey` or `keyVersion` remain

## Example .env Configuration

```bash
# Burn Wallet Private Keys
# Format: BURN_WALLET_PRIVATE_KEY_{CHAIN_ID}
# Never commit these values to version control!

# Arbitrum One (chainId: 42161)
BURN_WALLET_PRIVATE_KEY_42161=0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890

# Base (chainId: 84532)
BURN_WALLET_PRIVATE_KEY_84532=0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef

# Ethereum Mainnet (chainId: 1)
BURN_WALLET_PRIVATE_KEY_1=0x9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba
```

## Support

If you encounter issues:

1. Check that environment variables are set correctly
2. Verify chain IDs match your ChainConfiguration
3. Check application logs for specific error messages
4. Ensure private keys are valid (64 hex characters, optionally prefixed with 0x)
5. Verify wallet addresses match the private keys

