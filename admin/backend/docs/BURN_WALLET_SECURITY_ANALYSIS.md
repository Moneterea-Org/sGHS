# Burn Wallet Private Key Storage Security Analysis

## Current Implementation Assessment

### ✅ **What's Good**

1. **Encryption at Rest**: Private keys are encrypted using AES-256-GCM
   - Strong encryption algorithm
   - Authenticated encryption (prevents tampering)
   - Unique IV per encryption (prevents pattern analysis)

2. **Key Versioning**: Supports multiple encryption key versions
   - Allows key rotation without re-encrypting all data immediately

3. **In-Memory Decryption**: Keys are only decrypted when needed
   - Not stored in plaintext in memory permanently
   - Decrypted keys exist only during active use

### ⚠️ **Security Concerns**

#### 🔴 **CRITICAL RISKS**

1. **Database Compromise = Complete Breach**
   - If database is compromised, attacker gets encrypted keys
   - With encryption key (from env vars), all private keys can be decrypted
   - **Impact**: Total loss of control over burn wallets

2. **Weak Key Derivation**
   ```typescript
   // Current implementation:
   return crypto.scryptSync(key, 'salt', 32);
   ```
   - **Hardcoded salt** (`'salt'`) is a major security flaw
   - Same salt for all keys = same derived key for same input
   - Makes rainbow table attacks easier
   - **Should use**: Unique salt per encryption or proper KDF

3. **Encryption Key in Environment Variables**
   - If environment variables leak (logs, error messages, config dumps), all keys are compromised
   - No separation of concerns - same key encrypts all wallets
   - **Risk**: Single point of failure

4. **Database Backup Exposure**
   - Encrypted keys in database backups
   - If backups are compromised, keys can be decrypted later
   - **Risk**: Long-term exposure even after rotation

5. **Database Access Control**
   - Anyone with database read access can see encrypted keys
   - No field-level encryption or access controls
   - **Risk**: Insider threat, compromised credentials

6. **No Key Rotation Mechanism**
   - No automatic re-encryption when keys rotate
   - Old keys remain encrypted with old encryption keys
   - **Risk**: Accumulated risk over time

#### 🟡 **MEDIUM RISKS**

7. **Memory Dumps**
   - Decrypted keys in memory can be extracted via:
     - Memory dumps (core dumps, crash dumps)
     - Debugging tools
     - Memory inspection tools
   - **Mitigation**: Use secure memory clearing, but not implemented

8. **Logging Exposure**
   - If encryption/decryption errors are logged with sensitive data
   - Stack traces might expose keys
   - **Risk**: Accidental exposure in logs

9. **Application-Level Access**
   - Any code that can read from database can access encrypted keys
   - No additional access controls beyond database permissions
   - **Risk**: Compromised application = access to keys

---

## Security Best Practices Comparison

### Current Approach vs. Industry Best Practices

| Aspect | Current | Industry Best Practice | Risk Level |
|--------|---------|----------------------|------------|
| **Storage Location** | Database (encrypted) | Hardware Security Module (HSM) | 🔴 High |
| **Key Management** | Environment variables | Key Management Service (KMS) | 🔴 High |
| **Key Derivation** | Weak (hardcoded salt) | Strong (unique salt, proper KDF) | 🔴 Critical |
| **Access Control** | Database permissions | Field-level encryption + RBAC | 🟡 Medium |
| **Key Rotation** | Manual | Automated | 🟡 Medium |
| **Audit Trail** | Basic | Comprehensive | 🟡 Medium |
| **Backup Security** | Same as DB | Separate encryption | 🟡 Medium |

---

## Risk Assessment

### Attack Scenarios

#### Scenario 1: Database Breach
**Attack**: Attacker gains database access (SQL injection, compromised credentials, etc.)

**Impact**:
- ✅ Encrypted keys are protected (can't decrypt without encryption key)
- ❌ If encryption key is also compromised → **TOTAL BREACH**
- ❌ Encrypted keys can be extracted and cracked offline

**Probability**: Medium (database breaches are common)
**Severity**: Critical (total loss of control)

#### Scenario 2: Environment Variable Leak
**Attack**: Encryption key leaked via logs, error messages, or config exposure

**Impact**:
- ❌ All encrypted keys can be decrypted
- ❌ Immediate access to all burn wallet private keys

**Probability**: Low-Medium (common in misconfigured systems)
**Severity**: Critical

#### Scenario 3: Insider Threat
**Attack**: Malicious employee or compromised account with database access

**Impact**:
- ✅ Can see encrypted keys but can't decrypt (without encryption key)
- ❌ If they also have encryption key access → **TOTAL BREACH**

**Probability**: Low
**Severity**: Critical

#### Scenario 4: Application Compromise
**Attack**: Attacker compromises application server

**Impact**:
- ❌ Can access database and read encrypted keys
- ❌ Can access environment variables (encryption key)
- ❌ **TOTAL BREACH** - can decrypt all keys

**Probability**: Medium
**Severity**: Critical

---

## Recommendations

### 🎯 **Immediate Actions (Critical)**

#### 1. **Fix Key Derivation**
```typescript
// ❌ CURRENT (WEAK):
return crypto.scryptSync(key, 'salt', 32);

// ✅ RECOMMENDED:
private getEncryptionKey(version: number, salt?: Buffer): Buffer {
  const key = process.env[`ENCRYPTION_KEY_V${version}`];
  if (!key) {
    throw new Error(`Encryption key version ${version} not found`);
  }
  
  // Use unique salt per wallet or proper KDF
  const uniqueSalt = salt || crypto.randomBytes(16);
  return crypto.scryptSync(key, uniqueSalt, 32, {
    N: 16384, // CPU/memory cost
    r: 8,     // Block size
    p: 1,     // Parallelization
  });
}

// Store salt with encrypted data
encryptPrivateKey(privateKey: string, version: number): string {
  const salt = crypto.randomBytes(16); // Unique per encryption
  const encryptionKey = this.getEncryptionKey(version, salt);
  // ... rest of encryption
  // Store: salt:iv:authTag:encrypted
}
```

#### 2. **Implement Field-Level Access Control**
- Restrict database access to burn wallet table
- Use separate database user with minimal permissions
- Implement application-level access control

#### 3. **Secure Environment Variables**
- Use secret management service (AWS Secrets Manager, HashiCorp Vault, etc.)
- Never log encryption keys
- Rotate encryption keys regularly
- Use different keys per environment

#### 4. **Add Audit Logging**
```typescript
// Log all key access attempts
await this.auditLogsService.createAuditLog({
  staffId,
  action: AuditAction.BURN_WALLET_KEY_ACCESSED,
  description: `Private key decrypted for chain ${chainId}`,
  resource: AuditResource.BURN_WALLET,
  resourceId: walletId,
  severity: AuditSeverity.CRITICAL,
  metadata: {
    chainId,
    timestamp: new Date().toISOString(),
    ipAddress,
  },
});
```

### 🎯 **Short-Term Improvements (High Priority)**

#### 5. **Implement Key Rotation**
```typescript
async rotateEncryptionKey(newVersion: number) {
  // 1. Add new encryption key to environment
  // 2. Re-encrypt all wallets with new key
  // 3. Update keyVersion
  // 4. Keep old key for decryption during transition
}
```

#### 6. **Secure Memory Handling**
```typescript
// Clear sensitive data from memory
private clearSensitiveData(data: string): void {
  // Overwrite memory (if possible)
  // Note: JavaScript doesn't guarantee memory clearing
  // But we can try to minimize exposure
}

// Use secure memory for decrypted keys
private decryptPrivateKeySecure(encrypted: string, version: number): string {
  try {
    const decrypted = this.decryptPrivateKey(encrypted, version);
    // Use immediately and don't store
    return decrypted;
  } finally {
    // Attempt to clear (though JS doesn't guarantee this)
  }
}
```

#### 7. **Database Encryption at Rest**
- Enable database-level encryption (TDE, etc.)
- Encrypt database backups separately
- Use separate encryption keys for backups

### 🎯 **Long-Term Solutions (Best Practice)**

#### 8. **Hardware Security Module (HSM)**
**Best Practice**: Use HSM for key storage and operations

**Benefits**:
- Keys never leave HSM
- Hardware-level security
- Tamper-resistant
- FIPS 140-2 certified options

**Implementation**:
```typescript
// Use HSM for key operations
import { HSMClient } from '@aws-sdk/client-cloudhsm';

class HSMBurnWalletService {
  async signBurnTransaction(chainId: string, amount: number) {
    // Key operations happen in HSM
    // Private key never exposed to application
  }
}
```

**Options**:
- AWS CloudHSM
- Azure Key Vault (HSM-backed)
- Google Cloud HSM
- HashiCorp Vault (with HSM backend)
- Self-hosted HSM (Thales, Utimaco, etc.)

#### 9. **Key Management Service (KMS)**
**Alternative**: Use cloud KMS for encryption key management

**Benefits**:
- Centralized key management
- Automatic rotation
- Access control and audit logging
- Integration with IAM

**Implementation**:
```typescript
// Use AWS KMS, Azure Key Vault, or Google KMS
import { KMSClient, DecryptCommand } from '@aws-sdk/client-kms';

class KMSBurnWalletService {
  async decryptPrivateKey(encrypted: string): Promise<string> {
    // Decrypt using KMS
    const response = await kmsClient.send(
      new DecryptCommand({ CiphertextBlob: Buffer.from(encrypted) })
    );
    return response.Plaintext.toString();
  }
}
```

#### 10. **Multi-Signature Wallets**
**Best Practice**: Use multi-sig for burn operations

**Benefits**:
- Requires multiple keys to sign
- Reduces single point of failure
- Better security through distribution

**Implementation**:
- Use Gnosis Safe or similar multi-sig wallet
- Require 2-of-3 or 3-of-5 signatures
- Store keys in separate locations/HSMs

---

## Security Posture Comparison

### Current State: **🟡 MODERATE RISK**

**Strengths**:
- ✅ Encryption at rest
- ✅ Strong encryption algorithm
- ✅ Key versioning support

**Weaknesses**:
- ❌ Weak key derivation
- ❌ Single point of failure (encryption key)
- ❌ Database storage (even encrypted)
- ❌ No HSM/KMS

**Suitable For**:
- Development/Testing
- Low-value operations
- Non-production environments

**NOT Suitable For**:
- Production with significant funds
- Regulatory compliance requirements
- High-security environments

### With Immediate Fixes: **🟢 ACCEPTABLE RISK**

**Improvements**:
- ✅ Fixed key derivation
- ✅ Better access controls
- ✅ Audit logging
- ✅ Key rotation

**Suitable For**:
- Production with moderate funds
- Most business use cases
- With proper monitoring

### With HSM/KMS: **🟢 LOW RISK (BEST PRACTICE)**

**Improvements**:
- ✅ Hardware-level security
- ✅ Keys never exposed
- ✅ Industry-standard security

**Suitable For**:
- Production with significant funds
- Regulatory compliance
- Enterprise-grade security

---

## Migration Path

### Phase 1: Immediate Fixes (1-2 weeks)
1. Fix key derivation (unique salt)
2. Implement audit logging
3. Secure environment variables
4. Add access controls

### Phase 2: Short-Term (1-2 months)
5. Implement key rotation
6. Database encryption at rest
7. Secure backup encryption
8. Enhanced monitoring

### Phase 3: Long-Term (3-6 months)
9. Evaluate HSM/KMS solutions
10. Implement chosen solution
11. Migrate existing keys
12. Decommission old system

---

## Cost-Benefit Analysis

### Current Approach
**Cost**: Low (no additional infrastructure)
**Risk**: Moderate-High
**Suitable For**: Development, low-value operations

### With Fixes
**Cost**: Low-Medium (development time)
**Risk**: Moderate
**Suitable For**: Most production use cases

### With HSM/KMS
**Cost**: Medium-High ($200-2000/month for cloud HSM)
**Risk**: Low
**Suitable For**: High-value operations, compliance requirements

---

## Conclusion

**Answer to "Is it safe?"**: 

**For Development/Testing**: ✅ **Acceptable** (with fixes)
**For Production (Low-Medium Value)**: ⚠️ **Acceptable with immediate fixes**
**For Production (High Value/Compliance)**: ❌ **Not recommended** - Use HSM/KMS

### Immediate Action Items

1. **🔴 CRITICAL**: Fix key derivation (remove hardcoded salt)
2. **🔴 CRITICAL**: Secure encryption key storage (use secret manager)
3. **🟡 HIGH**: Implement audit logging for key access
4. **🟡 HIGH**: Add database access controls
5. **🟢 MEDIUM**: Plan HSM/KMS migration for production

### Bottom Line

The current implementation is **better than plaintext** but has **significant security weaknesses**. For production use, especially with significant funds, you should:

1. **Immediately**: Fix the critical issues (key derivation, key management)
2. **Short-term**: Implement recommended improvements
3. **Long-term**: Migrate to HSM/KMS for enterprise-grade security

The encryption provides a **baseline of protection**, but it's not sufficient for high-security production environments. The single point of failure (encryption key) and weak key derivation are the biggest concerns.

