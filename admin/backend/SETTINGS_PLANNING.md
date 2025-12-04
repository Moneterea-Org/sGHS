# Settings Page Planning Document

**Purpose**: Create an admin-accessible settings page to manage backend configurations that are currently hardcoded or in environment variables.

**Date**: Current Session
**Status**: Planning Phase

---

## Executive Summary

After scanning the entire backend codebase, we've identified **8 major categories** of settings that should be manageable through an admin interface:

1. **Security & Authentication** (15+ settings)
2. **Application Configuration** (10+ settings)
3. **Email & Communication** (5+ settings)
4. **Blockchain & Wallet** (15+ settings)
5. **KYC/AML Integration** (5+ settings)
6. **Session & Access Control** (10+ settings)
7. **Rate Limiting & Validation** (5+ settings)
8. **System & Maintenance** (5+ settings)

**Total Settings Identified**: ~70+ configurable items

---

## 1. Security & Authentication Settings

### 1.1 JWT Configuration

- **JWT_SECRET** (env) - Secret key for JWT tokens
- **JWT_ACCESS_EXPIRY** (env) - Access token expiry (default: '15m')
- **JWT_REFRESH_EXPIRY** (env) - Refresh token expiry (default: '7d')

**Current Location**: `auth.module.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🔴 High - Requires restart

### 1.2 Password Policies

- **MAX_FAILED_ATTEMPTS** (hardcoded: 5) - Max failed login attempts before lockout
- **LOCKOUT_DURATION** (hardcoded: 30 minutes) - Account lockout duration
- **Password expiry policy** - Days until password expires
- **Password complexity requirements** - Min length, special chars, etc.

**Current Location**: `auth.service.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟡 Medium

### 1.3 MFA Configuration

- **MFA_ENCRYPTION_KEY** (env) - Encryption key for MFA secrets
- **BACKUP_CODE_PEPPER** (env) - Pepper for backup codes (min 32 chars)
- **MFA required for Super Admin** (hardcoded: false)
- **Hardware key requirement** (hardcoded: false)

**Current Location**: `mfaservice/encryption-helpers/mfa.ts`, `sucurity-policies.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🔴 High

### 1.4 API Key Encryption

- **API_KEY_ENCRYPTION_KEY** (env) - Encryption key for API keys

**Current Location**: `utils/crypto.util.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🔴 High - Requires restart

### 1.5 IP Validation

- **ENABLE_IP_VALIDATION** (env) - Enable IP address validation for sessions

**Current Location**: `sucurity-guards/strategies/SessionStrategy.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟡 Medium

---

## 2. Application Configuration Settings

### 2.1 Server Configuration

- **API_PREFIX** (hardcoded: 'api') - Global API prefix
- **PORT** (hardcoded: 40000) - Server port
- **NODE_ENV** (env) - Environment (development/production)

**Current Location**: `main.ts`
**Admin Control**: ⚠️ Limited - Some require restart
**Sensitivity**: 🟢 Low

### 2.2 CORS Configuration

- **FRONTEND_URL** (env) - Allowed CORS origin
- **CORS credentials** (hardcoded: true)
- **Additional allowed origins** - Multiple frontend URLs

**Current Location**: `main.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟡 Medium - Security impact

### 2.3 Validation Pipe Settings

- **whitelist** (hardcoded: true) - Strip non-whitelisted properties
- **forbidNonWhitelisted** (hardcoded: true) - Reject non-whitelisted properties
- **transform** (hardcoded: true) - Auto-transform payloads

**Current Location**: `main.ts`
**Admin Control**: ⚠️ Advanced - Usually not changed
**Sensitivity**: 🟢 Low

### 2.4 Cookie Settings

- **Cookie secure flag** (env-based: production only)
- **Cookie sameSite** (hardcoded: 'strict')
- **Cookie domain** - Domain for cookies
- **Cookie maxAge** - Cookie expiration time

**Current Location**: `auth.service.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟡 Medium

---

## 3. Email & Communication Settings

### 3.1 Email Provider Configuration

- **RESEND_API_KEY** (env) - Resend API key
- **MAIL_FROM** (env) - Default sender email (default: 'noreply@sghs.io')
- **Security email sender** - Security team email address

**Current Location**: `mail/mail.service.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟡 Medium

### 3.2 Email Templates

- **FRONTEND_URL** (env) - Base URL for email links
- **Email signature** - Customizable email footer
- **Company branding** - Logo, colors in emails

**Current Location**: `mail/mail.service.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟢 Low

---

## 4. Blockchain & Wallet Settings

### 4.1 Smart Contract Addresses

- **SGHS_POLYGON_ADDRESS** (env) - Polygon mainnet contract
- **SGHS_BSC_ADDRESS** (env) - BSC mainnet contract
- **SGHS_AVALANCHE_ADDRESS** (env) - Avalanche mainnet contract
- **SGHS_ARBITRUM_ADDRESS** (env) - Arbitrum mainnet contract
- **SGHS_OPTIMISM_ADDRESS** (env) - Optimism mainnet contract
- **SGHS_SEPOLIA_ADDRESS** (env) - Sepolia testnet contract
- **SGHS_MUMBAI_ADDRESS** (env) - Mumbai testnet contract

**Current Location**: `wallet/config/token-config.service.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🔴 High - Critical for operations

### 4.2 Token Configuration

- **Token decimals** (hardcoded: 2 for sGHS) - Decimal places
- **Supported tokens** - List of supported tokens (USDT, USDC, DAI, BUSD)
- **Native token configs** - Chain-specific native tokens

**Current Location**: `wallet/config/token-config.service.ts`
**Admin Control**: ⚠️ Limited - Core functionality
**Sensitivity**: 🔴 High

### 4.3 Chain Configuration

- **Supported chains** - List of enabled blockchain networks
- **Default chain** - Default blockchain for operations
- **Chain RPC endpoints** - RPC URLs for each chain

**Current Location**: `wallet/chain-config.service.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🔴 High

---

## 5. KYC/AML Integration Settings

### 5.1 KYC Provider Configuration

- **DOJAH_API_KEY** (env) - Dojah API key
- **KYC_API_URL** (hardcoded: null) - KYC provider API URL
- **KYC provider selection** - Active KYC provider (Mock/External)

**Current Location**: `kyc/providers/external-kyc.provider.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟡 Medium

### 5.2 KYC Verification Settings

- **Document verification enabled** - Toggle document verification
- **Liveness check enabled** - Toggle liveness verification
- **Address verification enabled** - Toggle address verification
- **Sanctions screening enabled** - Toggle AML screening

**Current Location**: `kyc/providers/external-kyc.provider.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟡 Medium

### 5.3 KYC Confidence Thresholds

- **Minimum confidence score** - Required confidence for approval
- **Manual review threshold** - Score requiring manual review

**Current Location**: `kyc/` (implied)
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟡 Medium

---

## 6. Session & Access Control Settings

### 6.1 Super Admin Security Policy

**Current Location**: `auth/policies/sucurity-policies.ts`

#### MFA Requirements

- **mfaRequired** (hardcoded: false) - Require MFA for Super Admin
- **requireHardwareKey** (hardcoded: false) - Require hardware key (YubiKey)

#### IP Restrictions

- **ipWhitelistEnabled** (hardcoded: false) - Enable IP whitelist
- **allowedIPs** (hardcoded: ['127.0.0.1']) - List of allowed IP addresses

#### Geographic Restrictions

- **geoRestrictionEnabled** (hardcoded: true) - Enable geo-restrictions
- **allowedCountries** (hardcoded: ['GH', 'US', 'GB']) - Allowed country codes
- **blockVPNs** (hardcoded: false) - Block VPN connections
- **vpnCheckEnabled** (hardcoded: false) - Enable VPN detection

#### Session Management

- **maxSessionDuration** (hardcoded: 30 minutes) - Maximum session duration
- **idleTimeout** (hardcoded: 10 minutes) - Idle timeout before logout
- **maxConcurrentSessions** (hardcoded: 2) - Maximum concurrent sessions

#### Security Features

- **requireReauthForCritical** (hardcoded: true) - Require re-auth for critical actions
- **reauthValidityWindow** (hardcoded: 5 minutes) - Re-auth validity window
- **trustedProxies** (hardcoded: ['127.0.0.1']) - Trusted proxy IPs

**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🔴 High

### 6.2 Normal Staff Security Policy

**Current Location**: `auth/policies/sucurity-policies.ts`

- **businessHoursOnly** (hardcoded: false) - Restrict to business hours
- **allowedHours** (hardcoded: { start: 8, end: 18 }) - Allowed access hours
- **allowedDays** (hardcoded: [1,2,3,4,5]) - Allowed days (Mon-Fri)
- **timezone** (hardcoded: 'Africa/Accra') - Timezone for business hours
- **mfaRequired** (hardcoded: false) - Require MFA for normal staff

**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟡 Medium

### 6.3 Session Policies (Documented)

**Current Location**: `docs/access/auth.md`

#### Regular Staff Sessions

- **accessTokenExpiry** (documented: '15m')
- **refreshTokenExpiry** (documented: '7d')
- **maxSessionDuration** (documented: 2 hours)
- **idleTimeout** (documented: 15 minutes)
- **maxConcurrentSessions** (documented: 5)

#### Super Admin Sessions

- **accessTokenExpiry** (documented: '30m')
- **refreshTokenExpiry** (documented: '1d')
- **maxSessionDuration** (documented: 30 minutes)
- **idleTimeout** (documented: 10 minutes)
- **maxConcurrentSessions** (documented: 1)

**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟡 Medium

---

## 7. Rate Limiting & Validation Settings

### 7.1 Rate Limiting (Planned)

**Current Location**: `docs/dependencies/DEPENDENCIES.md` (planned)

- **API rate limit** - Requests per minute
- **Login rate limit** - Login attempts per IP
- **Password reset rate limit** - Password reset requests per hour

**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟡 Medium

### 7.2 Validation Settings

- **Request size limit** - Maximum request body size
- **File upload limits** - Max file size for uploads
- **Query depth limit** - Maximum query nesting depth

**Current Location**: Not yet implemented
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟢 Low

---

## 8. System & Maintenance Settings

### 8.1 Bootstrap Configuration

- **SUPER_PASSWORD** (env) - Super password for bootstrap
- **SUPER_ADMIN_EMAIL** (env) - Default super admin email
- **SUPER_ADMIN_PASSWORD** (env) - Default super admin password
- **SUPER_ADMIN_FIRST_NAME** (env) - Default first name
- **SUPER_ADMIN_LAST_NAME** (env) - Default last name
- **SUPER_ADMIN_MIDDLE_NAME** (env) - Default middle name
- **SUPER_ADMIN_PHONE** (env) - Default phone number

**Current Location**: `bootstrap/bootstrap.service.ts`
**Admin Control**: ⚠️ Limited - Initial setup only
**Sensitivity**: 🔴 High

### 8.2 Audit Logging

- **Environment** (env-based: NODE_ENV) - Environment name
- **Region** (hardcoded: 'us-east-1') - Deployment region
- **Deployment ID** (hardcoded: 'deploy-2024-12-19-001') - Deployment identifier

**Current Location**: `auditlogs/auditlogs.service.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟢 Low

### 8.3 Cleanup & Maintenance

- **Data retention period** - How long to keep old data
- **Auto-cleanup enabled** - Enable automatic cleanup jobs
- **Cleanup schedule** - Cron schedule for cleanup jobs

**Current Location**: `cleanup/cleanup.service.ts`
**Admin Control**: ✅ Should be manageable
**Sensitivity**: 🟡 Medium

---

## 9. Database & Infrastructure Settings

### 9.1 Database Configuration

- **DATABASE_URL** (env) - PostgreSQL connection string
- **Connection pool size** - Database connection pool settings
- **Query timeout** - Maximum query execution time

**Current Location**: Prisma configuration
**Admin Control**: ⚠️ Limited - Infrastructure level
**Sensitivity**: 🔴 High

### 9.2 Redis Configuration

- **REDIS_URL** (env) - Redis connection string
- **Cache TTL** - Default cache time-to-live
- **Session store** - Redis session storage settings

**Current Location**: Not yet implemented (planned)
**Admin Control**: ⚠️ Limited - Infrastructure level
**Sensitivity**: 🟡 Medium

---

## Settings Categorization Summary

### By Sensitivity Level

**🔴 High Sensitivity** (Requires careful management, audit logging)

- JWT secrets and encryption keys
- Password policies
- MFA configuration
- Smart contract addresses
- Bootstrap credentials
- Database connections

**🟡 Medium Sensitivity** (Standard admin control)

- CORS configuration
- Email settings
- KYC provider settings
- Security policies
- Session management
- Rate limiting

**🟢 Low Sensitivity** (General configuration)

- Email templates
- UI/UX settings
- Audit logging metadata
- Validation pipe settings

### By Change Frequency

**Rarely Changed** (Set once, rarely modified)

- Encryption keys
- Smart contract addresses
- Database connections
- Bootstrap settings

**Occasionally Changed** (Modified for policy updates)

- Security policies
- Session timeouts
- Rate limits
- KYC thresholds

**Frequently Changed** (Regular updates)

- Email templates
- CORS origins
- Allowed IPs
- Business hours

### By Restart Requirement

**Requires Application Restart**

- JWT secrets
- Encryption keys
- Database connections
- Port/prefix changes

**No Restart Required** (Hot reload)

- Security policies
- Session settings
- Email templates
- CORS origins (if dynamic)

---

## Recommended Implementation Approach

### Phase 1: High-Value, Low-Risk Settings

1. **Email Configuration** - Templates, sender addresses
2. **CORS Settings** - Allowed origins
3. **Session Management** - Timeouts, concurrent sessions
4. **Business Hours** - Staff access restrictions
5. **KYC Thresholds** - Confidence scores

### Phase 2: Security Policies

1. **IP Whitelisting** - Allowed IPs for Super Admin
2. **Geographic Restrictions** - Allowed countries
3. **MFA Requirements** - Enable/disable MFA
4. **Password Policies** - Complexity, expiry

### Phase 3: Advanced Configuration

1. **Smart Contract Addresses** - Blockchain contracts
2. **Rate Limiting** - API rate limits
3. **Audit Logging** - Retention, metadata
4. **Cleanup Jobs** - Schedules, retention

### Phase 4: Critical Settings (Read-Only or Restricted)

1. **Encryption Keys** - View only, change requires restart
2. **Database Connections** - View only
3. **Bootstrap Settings** - Initial setup only

---

## Database Schema Proposal

### Settings Table Structure

```prisma
model Setting {
  id            String   @id @default(cuid())
  category      String   // 'security', 'email', 'blockchain', etc.
  key           String   @unique
  value         String?  // JSON string for complex values
  type          String   // 'string', 'number', 'boolean', 'json', 'array'
  label         String   // Human-readable label
  description   String?  // Help text
  defaultValue  String?  // Default value
  isSensitive   Boolean  @default(false) // Mask in UI
  requiresRestart Boolean @default(false)
  isReadOnly    Boolean  @default(false)
  validation    Json?    // Validation rules (min, max, pattern, etc.)
  updatedBy     String?  // Staff ID who last updated
  updatedAt     DateTime @updatedAt
  createdAt     DateTime @default(now())
  
  // Audit trail
  history       SettingHistory[]
  
  @@index([category])
  @@index([key])
}

model SettingHistory {
  id        String   @id @default(cuid())
  settingId String
  setting   Setting  @relation(fields: [settingId], references: [id])
  oldValue  String?
  newValue  String?
  changedBy String   // Staff ID
  reason    String?  // Change reason/notes
  createdAt DateTime @default(now())
  
  @@index([settingId])
  @@index([createdAt])
}
```

---

## API Endpoints Proposal

### Settings Management

```
GET    /api/settings                    # Get all settings (paginated, filtered)
GET    /api/settings/:category          # Get settings by category
GET    /api/settings/:key               # Get single setting
PUT    /api/settings/:key               # Update setting
PATCH  /api/settings/bulk               # Bulk update settings
GET    /api/settings/:key/history       # Get setting change history
GET    /api/settings/categories         # Get all categories
```

### Settings Validation

```
POST   /api/settings/:key/validate      # Validate setting value before save
GET    /api/settings/:key/preview       # Preview setting change impact
```

---

## Frontend UI Structure Proposal

### Settings Page Layout

```
/settings
├── /security
│   ├── Authentication
│   ├── MFA Configuration
│   ├── IP Restrictions
│   ├── Geographic Restrictions
│   └── Session Management
├── /application
│   ├── Server Configuration
│   ├── CORS Settings
│   └── Validation Settings
├── /email
│   ├── Provider Configuration
│   ├── Templates
│   └── Branding
├── /blockchain
│   ├── Smart Contracts
│   ├── Token Configuration
│   └── Chain Settings
├── /kyc
│   ├── Provider Settings
│   ├── Verification Settings
│   └── Thresholds
├── /access-control
│   ├── Super Admin Policy
│   ├── Staff Policy
│   └── Session Policies
├── /rate-limiting
│   └── API Limits
└── /system
    ├── Audit Logging
    ├── Cleanup Jobs
    └── Maintenance
```

---

## Security Considerations

### Access Control

- **Super Admin Only**: Encryption keys, database connections, bootstrap
- **Admin + Super Admin**: Security policies, blockchain settings
- **All Staff (View Only)**: General application settings

### Audit Logging

- **All changes logged** with:
  - Who changed it
  - When it was changed
  - Old value → New value
  - Reason for change (optional)

### Validation

- **Server-side validation** for all settings
- **Type checking** (string, number, boolean, JSON)
- **Range validation** (min/max for numbers)
- **Pattern validation** (regex for strings)
- **Dependency validation** (some settings depend on others)

### Change Approval (Optional)

- **Two-factor approval** for critical settings
- **Change requests** for high-sensitivity settings
- **Rollback capability** for recent changes

---

## Implementation Checklist

### Backend Tasks

- [ ] Create Prisma schema for Settings and SettingHistory
- [ ] Create Settings module (service, controller, DTOs)
- [ ] Create Settings service with CRUD operations
- [ ] Implement validation for each setting type
- [ ] Add audit logging for setting changes
- [ ] Create migration to seed initial settings
- [ ] Add permission checks (who can change what)
- [ ] Implement setting change notifications
- [ ] Add API endpoints for settings management
- [ ] Create settings cache layer (Redis)

### Frontend Tasks

- [ ] Create settings page structure
- [ ] Build settings form components
- [ ] Implement category-based navigation
- [ ] Add setting validation UI
- [ ] Create change history viewer
- [ ] Add confirmation dialogs for sensitive changes
- [ ] Implement bulk update functionality
- [ ] Add search/filter for settings
- [ ] Create settings export/import (optional)

### Testing Tasks

- [ ] Unit tests for settings service
- [ ] Integration tests for settings API
- [ ] E2E tests for settings UI
- [ ] Security tests (access control)
- [ ] Validation tests (all setting types)

---

## Next Steps

1. **Review & Approval**: Review this planning document
2. **Schema Design**: Finalize database schema
3. **Priority Setting**: Determine which settings to implement first
4. **API Design**: Design detailed API contracts
5. **UI Mockups**: Create UI mockups for settings pages
6. **Implementation**: Begin Phase 1 implementation

---

**Document Status**: ✅ Complete
**Last Updated**: Current Session
**Next Review**: After approval
