# Platform Authentication & Security System

## Table of Contents

1. Executive Summary
2. System Architecture Overview
3. Authentication Flow
4. Security Layers
5. Super Administrator Protection
6. Multi-Factor Authentication (MFA)
7. Session Management
8. Audit & Monitoring
9. Technical Implementation
10. Security Policies & Configuration

---

## 1. Executive Summary

The sGHS Platform implements a multi-layered authentication and security system designed specifically for a fintech platform handling sensitive financial transactions. The system provides differentiated security controls based on staff member roles, with enhanced protection for Super Administrator accounts that have access to critical platform functions.

### Key Features

- Role-Based Access Control (RBAC)
- Multi-Factor Authentication (MFA)
- Geolocation and IP-based access controls
- Real-time suspicious activity detection
- Comprehensive audit logging
- Session management with automatic timeout
- Password security policies
- Rate limiting and brute-force protection

### Security Compliance

The system is designed to meet financial industry security standards including:
- PCI DSS requirements for authentication
- SOC 2 compliance controls
- GDPR data protection requirements
- Local regulatory requirements for financial platforms

---

## 2. System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT APPLICATION                        │
│                     (Web/Mobile Interface)                       │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ HTTPS Request
                             ↓
┌─────────────────────────────────────────────────────────────────┐
│                      API GATEWAY / LOAD BALANCER                 │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ↓
┌─────────────────────────────────────────────────────────────────┐
│                    AUTHENTICATION SERVICE                        │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  1. Request Validation                                    │  │
│  │  2. Rate Limiting                                         │  │
│  │  3. Suspicious Activity Detection                         │  │
│  │  4. Staff Lookup & Status Check                           │  │
│  │  5. Password Verification                                 │  │
│  │  6. MFA Verification (if required)                        │  │
│  │  7. IP & Geolocation Validation (Super Admin)            │  │
│  │  8. Business Hours Check (Normal Staff)                   │  │
│  │  9. Session Creation                                      │  │
│  │  10. Token Generation (JWT)                              │  │
│  │  11. Audit Logging                                        │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────────┘
                             │
                ┌────────────┼────────────┐
                │            │            │
                ↓            ↓            ↓
        ┌───────────┐ ┌──────────┐ ┌──────────┐
        │ Database  │ │  Redis   │ │  Email   │
        │  (Prisma) │ │ (Session)│ │ Service  │
        └───────────┘ └──────────┘ └──────────┘
```

---

I can see the issue. Sections 3.2 and 3.3 are missing the opening triple backticks (```). Here's the corrected version:

---

## 3. Authentication Flow

### 3.1 Staff Onboarding Flow

```
┌──────────────┐
│ Super Admin  │
└──────┬───────┘
       │
       │ 1. Initiate Staff Signup
       ↓
┌────────────────────────────────────────────────┐
│ System validates:                              │
│ - Email not already registered                 │
│ - Role exists and is active                    │
│ - Admin has permission to create staff member  │
└──────┬──────────────────────────────────────── ┘
       │
       │ 2. Generate JWT Token
       ↓
┌─────────────────────────────────────────┐
│ Token includes:                         │
│ - Email                                 │
│ - Role ID                               │
│ - Department                            │
│ - Created by (Admin ID)                 │
│ - Expiry (24 hours)                     │
└──────┬──────────────────────────────────┘
       │
       │ 3. Send email with signup link
       ↓
┌──────────────┐
│ New Staff    │
└──────┬───────┘
       │
       │ 4. Click signup link
       ↓
┌─────────────────────────────────────────┐
│ System verifies token:                   │
│ - Token is valid                        │
│ - Token not expired                     │
│ - Token matches database record         │
└──────┬──────────────────────────────────┘
       │
       │ 5. Complete registration form
       ↓
┌─────────────────────────────────────────┐
│ Staff provides:                          │
│ - Personal information                   │
│ - Contact details                       │
│ - Emergency contact                     │
│ - Password (hashed with bcrypt)         │
└──────┬──────────────────────────────────┘
       │
       │ 6. Create account
       ↓
┌─────────────────────────────────────────┐
│ Account created with status:             │
│ PENDING_APPROVAL                        │
└─────────────────────────────────────────┘
```

---

### 3.2 Normal Staff Login Flow

```
┌──────────────┐
│ Normal Staff │
└──────┬───────┘
       │
       │ 1. Enter credentials (email + password)
       ↓
┌──────────────────────────────────────────────────────────────┐
│ PHASE 1: COMMON SECURITY CHECKS (ALL STAFF)                  │
├──────────────────────────────────────────────────────────────┤
│ 1.1 Rate Limiting Check                                      │
│     - Track login attempts per IP                            │
│     - Block if too many attempts in time window              │
├──────────────────────────────────────────────────────────────┤
│ 1.2 Staff Lookup                                             │
│     - Find staff member by email                             │
│     - Check account not deactivated                          │
├──────────────────────────────────────────────────────────────┤
│ 1.3 Suspicious Activity Detection                            │
│     - Check for unusual login patterns                       │
│     - Detect multiple failed attempts                        │
│     - Flag rapid-fire login attempts                         │
├──────────────────────────────────────────────────────────────┤
│ 1.4 Account Status Check                                     │
│     - Verify account is ACTIVE                               │
│     - Check account not locked                               │
│     - Verify not suspended/terminated                        │
├──────────────────────────────────────────────────────────────┤
│ 1.5 Password Expiry Check                                    │
│     - Check if password older than 90 days                   │
│     - Force password reset if expired                        │
└──────┬───────────────────────────────────────────────────────┘
       │
       │ All checks passed
       ↓
┌──────────────────────────────────────────────────────────────┐
│ PHASE 2: NORMAL STAFF-SPECIFIC CHECKS                        │
├──────────────────────────────────────────────────────────────┤
│ 2.1 Business Hours Check (NORMAL STAFF ONLY)                 │
│     - Get current time in Africa/Accra timezone              │
│     - Verify within hours: 8 AM - 6 PM                       │
│     - Verify weekday (Monday-Friday)                         │
│     - Block if outside business hours                        │
└──────┬───────────────────────────────────────────────────────┘
       │
       │ Business hours check passed
       ↓
┌──────────────────────────────────────────────────────────────┐
│ 2.2 Password Verification                                    │
│     - Compare provided password with stored hash             │
│     - Use bcrypt for secure comparison                       │
└──────┬───────────────────────────────────────────────────────┘
       │
       ├─── Password Invalid ──→ Increment failed attempts
       │                         → Lock if max attempts (5) reached
       │                         → Send lockout email
       │                         → Return error
       │
       │ Password Valid
       ↓
┌──────────────────────────────────────────────────────────────┐
│ PHASE 3: TOKEN GENERATION                                    │
├──────────────────────────────────────────────────────────────┤
│ 3.1 Generate Access Token (JWT)                              │
│     - Expiry: 15 minutes                                     │
│     - Contains: Staff ID, Email, Role, Permissions           │
├──────────────────────────────────────────────────────────────┤
│ 3.2 Generate Refresh Token                                   │
│     - Random 32-byte hex string                              │
│     - Expiry: 7 days                                         │
│     - Stored in database                                     │
├──────────────────────────────────────────────────────────────┤
│ 3.3 Update Staff Record                                      │
│     - Reset failed login attempts to 0                       │
│     - Update last login timestamp                            │
│     - Increment total login count                            │
│     - Store last IP and user agent                           │
├──────────────────────────────────────────────────────────────┤
│ 3.4 Create Audit Log                                         │
│     - Action: LOGIN_SUCCESS                                  │
│     - IP Address, User Agent                                 │
│     - Timestamp                                              │
└──────┬───────────────────────────────────────────────────────┘
       │
       │ Return tokens and staff member data
       ↓
┌──────────────┐
│ Normal Staff │
│ (Logged In)  │
└──────────────┘
```

---

### 3.3 Super Administrator Login Flow.   

```
┌──────────────────┐
│ Super Admin      │
└────────┬─────────┘
         │
         │ 1. Enter credentials + MFA code
         ↓
┌──────────────────────────────────────────────────────────────┐
│ PHASE 1: COMMON SECURITY CHECKS                              │
│ (Same as standard login: rate limiting, staff lookup, etc.)  │
└────────┬─────────────────────────────────────────────────────┘
         │
         │ All common checks passed
         ↓
┌──────────────────────────────────────────────────────────────┐
│ PHASE 2: SUPER ADMIN-SPECIFIC SECURITY CHECKS                │
├──────────────────────────────────────────────────────────────┤
│ 2.1 IP Whitelist Validation (SUPER ADMIN ONLY)               │
│     - Extract client IP address                              │
│     - Check against allowed IPs list                         │
│     - Block if IP not whitelisted                            │
│     - Send security alert email                              │
│     - Log unauthorized access attempt                        │
├──────────────────────────────────────────────────────────────┤
│ 2.2 Geolocation Validation (SUPER ADMIN ONLY)                │
│     - Lookup IP geolocation                                  │
│     - Check country against allowed list                     │
│     - Block if from unauthorized country                     │
│     - Send security alert email                              │
│     - Log geographical violation                             │
├──────────────────────────────────────────────────────────────┤
│ 2.3 MFA Verification (MANDATORY FOR SUPER ADMIN)             │
│     - Check if MFA enabled on account                        │
│     - Require MFA code in request                            │
│     - Verify TOTP code using secret                          │
│     - Allow 30-second window for clock drift                 │
│     - Support backup codes as fallback                       │
│     - Log MFA verification result                            │
└────────┬─────────────────────────────────────────────────────┘
         │
         │ All Super Admin checks passed
         ↓
┌──────────────────────────────────────────────────────────────┐
│ 2.4 Password Verification                                    │
│     - Stricter attempt limit (3 vs 5 for normal staff)       │
│     - Longer lockout duration (60 min vs 30 min)             │
└────────┬─────────────────────────────────────────────────────┘
         │
         │ Password valid
         ↓
┌──────────────────────────────────────────────────────────────┐
│ PHASE 3: SESSION MANAGEMENT                                  │
├──────────────────────────────────────────────────────────────┤
│ 3.1 Terminate Existing Sessions                              │
│     - Find all active Super Admin sessions                   │
│     - Revoke all existing refresh tokens                     │
│     - Clear in-memory session data                           │
│     - Log session termination                                │
├──────────────────────────────────────────────────────────────┤
│ 3.2 Create New Session                                       │
│     - Generate unique session ID                             │
│     - Store session metadata:                                │
│       * Staff ID                                             │
│       * Login timestamp                                      │
│       * Last activity timestamp                              │
│       * IP address                                           │
│       * User agent                                           │
│       * isSuperAdmin flag                                    │
│     - Set session timeout: 30 minutes                        │
│     - Set idle timeout: 10 minutes                           │
└────────┬─────────────────────────────────────────────────────┘
         │
         ↓
┌──────────────────────────────────────────────────────────────┐
│ PHASE 4: TOKEN GENERATION                                    │
├──────────────────────────────────────────────────────────────┤
│ 4.1 Generate Access Token (JWT)                              │
│     - Expiry: 30 minutes (vs 15 min for normal staff)        │
│     - Contains session ID                                    │
│     - Contains isSuperAdmin flag                             │
├──────────────────────────────────────────────────────────────┤
│ 4.2 Generate Refresh Token                                   │
│     - Expiry: 1 day (vs 7 days for normal staff)             │
└────────┬─────────────────────────────────────────────────────┘
         │
         ↓
┌──────────────────────────────────────────────────────────────┐
│ PHASE 5: NOTIFICATION & AUDIT                                │
├──────────────────────────────────────────────────────────────┤
│ 5.1 Send Security Alert Email                                │
│     - Subject: Super Admin Login Notification                │
│     - Details: IP, location, timestamp                       │
│     - Severity: Info                                         │
├──────────────────────────────────────────────────────────────┤
│ 5.2 Create Detailed Audit Log                                │
│     - Action: SUPER_ADMIN_LOGIN_SUCCESS                      │
│     - All security check results                             │
│     - IP, location, device info                              │
└────────┬─────────────────────────────────────────────────────┘
         │
         ↓
┌──────────────────┐
│ Super Admin      │
│ (Logged In)      │
└──────────────────┘
```
---

## 4. Security Layers

### 4.1 Layer 1: Rate Limiting

**Purpose:** Prevent brute-force attacks by limiting login attempts per IP address.

**Implementation:**
- Track all login attempts with timestamps
- Store attempts in memory mapped by IP address
- Window: 15 minutes
- Threshold: 5 failed attempts from same IP
- Action: Block IP temporarily, log suspicious activity

**Business Impact:**
Protects against automated attacks while allowing legitimate staff member reasonable retry attempts.

### 4.2 Layer 2: Suspicious Activity Detection

**Purpose:** Identify and block unusual login patterns that may indicate account compromise.

**Detection Criteria:**
- Multiple failed login attempts in short timeframe
- Login attempts from new/unusual locations
- Rapid succession of login requests
- Access from known VPN/proxy services
- Login outside normal staff member behavior patterns

**Response Actions:**
- Flag account for review
- Require additional verification
- Send security alert to staff member
- Create high-priority audit log
- Optional: Temporary account lock

### 4.3 Layer 3: Account Status Validation

**Purpose:** Ensure only authorized, active accounts can access the system.

**Status Checks:**

| Status | Can Login | Notes |
|--------|-----------|-------|
| PENDING_APPROVAL | No | Newly created, awaiting approval |
| ACTIVE | Yes | Normal operational status |
| INACTIVE | No | Temporarily deactivated |
| SUSPENDED | No | Administrative suspension |
| TERMINATED | No | Permanently disabled |

**Additional Checks:**
- Account not locked due to failed attempts
- Account not deactivated (deactivatedAt is null)
- Password not expired (within 90 days)

### 4.4 Layer 4: Password Security

**Password Requirements:**
- Minimum length: 12 characters
- Must contain uppercase letters
- Must contain lowercase letters
- Must contain numbers
- Must contain special characters
- Cannot be common password
- Cannot match previous 5 passwords

**Storage:**
- Hashed using bcrypt with salt rounds: 12
- Never stored in plain text
- Never transmitted in logs or audit trails

**Expiry Policy:**
- Regular staff member: 90 days
- Super administrators: 90 days (cannot be disabled)
- Warning notifications: 7 days before expiry
- Force password change on expiry

### 4.5 Layer 5: Account Lockout

**Regular Staffs:**
- Maximum failed attempts: 5
- Lockout duration: 30 minutes
- Automatic unlock after duration
- Manual unlock by administrator

**Super Administrators:**
- Maximum failed attempts: 3
- Lockout duration: 60 minutes
- Automatic unlock after duration
- Manual unlock requires security team approval

**Lockout Actions:**
- Revoke all active sessions
- Send email notification to staff member
- Create audit log entry
- Alert security team for Super Admin accounts

### 4.6 Business Hours Enforcement

**Purpose:** Limit Normal Staff access to normal business hours to reduce attack surface.

**Policy:**
- Days: Monday to Friday
- Hours: 8:00 AM to 6:00 PM
- Timezone: Africa/Accra (GMT)
- Holidays: No exceptions (must be manually disabled if needed)

**Emergency Access:**
To enable 24/7 access temporarily:
1. Security team updates configuration
2. Sets NORMAL_STAFF_SECURITY_POLICY.businessHoursOnly = false
3. Documents reason in change log
4. Re-enables restriction after emergency resolved
---

## 5. Super Administrator Protection

### 5.1 IP Whitelisting

**Purpose:** Restrict Super Admin access to approved network locations only.

**Configuration:**
```
Allowed IPs:
- 127.0.0.1 (localhost for testing)
- 203.0.113.10 (office network)
- 198.51.100.5 (VPN gateway)
```

**Process:**
1. Extract client IP from request
2. Compare against whitelist
3. Block if not whitelisted
4. Log unauthorized attempt
5. Send security alert email
6. Notify security team

**Bypass:** Not possible. No emergency bypass mechanism for security integrity.

### 5.2 Geolocation Restrictions

**Purpose:** Prevent Super Admin access from unauthorized countries.

**Allowed Countries:**
- Ghana (GH) - Primary operations
- United States (US) - Partner office
- United Kingdom (GB) - Compliance office

**Implementation:**
```
┌─────────────────┐
│ Login Request   │
└────────┬────────┘
         │
         ↓
┌─────────────────────────────┐
│ Extract IP Address          │
└────────┬────────────────────┘
         │
         ↓
┌─────────────────────────────┐
│ IP Geolocation Lookup       │
│ (Using GeoIP-Lite + IP-API) │
└────────┬────────────────────┘
         │
         ↓
┌─────────────────────────────┐
│ Check Country Code          │
│ Against Allowed List        │
└────────┬────────────────────┘
         │
         ├─── Not Allowed ──→ Block Access
         │                    → Send Alert
         │                    → Log Violation
         │
         │ Allowed
         ↓
┌─────────────────────────────┐
│ Store Location in Database  │
│ (country, city, timezone)   │
└─────────────────────────────┘
```

**False Positives:**
- VPN detection may flag legitimate remote workers
- Corporate proxy may show different location
- Solution: Add specific IPs to whitelist instead

### 5.3 Mandatory MFA

**Requirement:** All Super Administrator accounts MUST have MFA enabled. No exceptions.

**Enforcement:**
- Cannot disable MFA on Super Admin accounts
- MFA setup required before first login
- MFA code required for every login
- Backup codes provided for emergency access
- Hardware key support (future enhancement)

**Failure Handling:**
- Invalid MFA code counts toward failed attempts
- After 3 failed MFA verifications, account locked
- Security team notified immediately
- Staff receives security alert email

---

## 6. Multi-Factor Authentication (MFA)

### 6.1 MFA Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    MFA SYSTEM COMPONENTS                      │
├──────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌─────────────────┐         ┌──────────────────┐          │
│  │ Authenticator   │◄────────┤  TOTP Secret     │          │
│  │ App             │  Scan   │  (Base32 String) │          │
│  │ (Google/Authy)  │  QR     └──────────────────┘          │
│  └────────┬────────┘                                         │
│           │                                                   │
│           │ Generate 6-digit code                            │
│           │ (Changes every 30 seconds)                       │
│           ↓                                                   │
│  ┌─────────────────┐                                         │
│  │ Staff enters     │                                         │
│  │ MFA code        │                                         │
│  └────────┬────────┘                                         │
│           │                                                   │
│           │ Submit to server                                 │
│           ↓                                                   │
│  ┌─────────────────────────────────────┐                    │
│  │ Server Verification:                 │                    │
│  │ 1. Retrieve staff member's TOTP secret      │                    │
│  │ 2. Generate expected code           │                    │
│  │ 3. Compare with submitted code      │                    │
│  │ 4. Allow ±30 second time window     │                    │
│  │ 5. Check against used codes list    │                    │
│  └────────┬────────────────────────────┘                    │
│           │                                                   │
│           ├─── Valid ──→ Grant Access                        │
│           │              Log Success                          │
│           │                                                   │
│           └─── Invalid ──→ Increment Failed Attempts         │
│                            Log Failure                        │
│                            Send Alert if Threshold           │
└──────────────────────────────────────────────────────────────┘
```

### 6.2 MFA Setup Process

```
┌──────────────┐
│ Staff         │
└──────┬───────┘
       │
       │ 1. Request MFA Setup
       ↓
┌──────────────────────────────────────┐
│ System generates TOTP secret         │
│ - Random Base32 string               │
│ - Stored encrypted in database       │
└──────┬───────────────────────────────┘
       │
       │ 2. Generate QR code
       ↓
┌──────────────────────────────────────┐
│ QR code contains:                    │
│ - Issuer: "sGHS Platform"            │
│ - Account: staff member@email.com            │
│ - Secret: TOTP secret                │
│ - Algorithm: SHA1                    │
│ - Digits: 6                          │
│ - Period: 30 seconds                 │
└──────┬───────────────────────────────┘
       │
       │ 3. Display QR code and manual entry code
       ↓
┌──────────────┐
│ Staff         │
└──────┬───────┘
       │
       │ 4. Scan QR with authenticator app
       ↓
┌──────────────────────────────────────┐
│ Staff enters verification code        │
│ to confirm setup                     │
└──────┬───────────────────────────────┘
       │
       │ 5. Verify code
       ↓
┌──────────────────────────────────────┐
│ System verifies code:                │
│ - Code must be valid                 │
│ - Must not be previously used        │
│ - Must be within time window         │
└──────┬───────────────────────────────┘
       │
       │ Valid
       ↓
┌──────────────────────────────────────┐
│ Enable MFA:                          │
│ - Set twoFactorEnabled = true        │
│ - Set mfaEnforcedAt = now            │
│ - Generate 8 backup codes            │
│ - Hash and store backup codes        │
│ - Create audit log                   │
└──────┬───────────────────────────────┘
       │
       │ 6. Display backup codes (one-time only)
       ↓
┌──────────────┐
│ Staff saves   │
│ backup codes │
└──────────────┘
```

### 6.3 Backup Codes

**Purpose:** Provide emergency access if staff member loses access to authenticator app.

**Generation:**
- 8 unique codes per staff member
- Format: XXXX-XXXX (8 alphanumeric characters)
- Generated using cryptographically secure random
- Hashed with bcrypt before storage

**Usage:**
- Can be used once only
- Removed from database after use
- Triggers security alert email
- Staff should regenerate codes after use

**Example Backup Codes:**
```
A7F3-B9E2
C4D8-F1A6
E9B2-C7D4
F3A8-E1B9
B6C2-D8F4
D1E7-A3C9
F8B4-C2D6
A9E3-F7B1
```

---

## 7. Session Management

### 7.1 Session Lifecycle

```
┌─────────────────────────────────────────────────────────────┐
│                    SESSION LIFECYCLE                         │
└─────────────────────────────────────────────────────────────┘

┌──────────────┐
│ Login        │
└──────┬───────┘
       │ Create Session
       ↓
┌────────────────────────────────────────┐
│ Active Session                          │
│ ┌────────────────────────────────────┐ │
│ │ Session Data:                      │ │
│ │ - Session ID                       │ │
│ │ - Staff ID                         │ │
│ │ - Login timestamp                  │ │
│ │ - Last activity timestamp          │ │
│ │ - IP address                       │ │
│ │ - Staff agent                       │ │
│ │ - isSuperAdmin flag                │ │
│ └────────────────────────────────────┘ │
│                                         │
│ Timeouts:                               │
│ Regular Staff: 15 min idle, 2 hr max    │
│ Super Admin: 10 min idle, 30 min max   │
└────────┬────────────────────────────────┘
         │
         │ Activity detected
         ↓ Update last activity
         ↑ Continue session
         │
         │
         ├─── Timeout Exceeded ────────┐
         │                              │
         ├─── Manual Logout ────────────┤
         │                              │
         ├─── Security Event ───────────┤
         │   (suspicious activity)      │
         │                              ↓
         │                    ┌─────────────────┐
         │                    │ Terminate       │
         │                    │ Session         │
         │                    └─────────────────┘
         │                              │
         │                              ↓
         │                    ┌─────────────────┐
         │                    │ Revoke tokens   │
         │                    │ Clear session   │
         │                    │ Log event       │
         │                    └─────────────────┘
         │
         └──────────────────────────────────────┐
                                                 ↓
                                    ┌────────────────────┐
                                    │ Session Ended      │
                                    │ Staff must re-login │
                                    └────────────────────┘
```

### 7.2 Session Storage

**Regular Staffs:**
```javascript
{
  sessionId: "a3f5b2e8c1d7f4a9b2e6c8d1f5a3b7e9",
  staff memberId: "staff member-uuid-here",
  loginAt: "2025-01-15T09:30:00Z",
  lastActivity: "2025-01-15T10:45:00Z",
  ipAddress: "203.0.113.45",
  staff memberAgent: "Mozilla/5.0...",
  isSuperAdmin: false,
  maxAge: 7200000,        // 2 hours in milliseconds
  idleTimeout: 900000     // 15 minutes in milliseconds
}
```

**Super Administrators:**
```javascript
{
  sessionId: "f9e2c8a1b7d4f3a6e9b2c5d8f1a4b7e3",
  staff memberId: "super-admin-uuid-here",
  loginAt: "2025-01-15T09:30:00Z",
  lastActivity: "2025-01-15T09:45:00Z",
  ipAddress: "203.0.113.10",
  staff memberAgent: "Mozilla/5.0...",
  isSuperAdmin: true,
  maxAge: 1800000,        // 30 minutes in milliseconds
  idleTimeout: 600000,    // 10 minutes in milliseconds
  mfaVerifiedAt: "2025-01-15T09:30:00Z"
}
```

### 7.3 Session Validation

**On Every Request:**
1. Extract session ID from JWT token
2. Retrieve session from storage
3. Verify session exists
4. Check session not expired (loginAt + maxAge)
5. Check session not idle (lastActivity + idleTimeout)
6. For Super Admin: Verify IP still matches
7. Update lastActivity timestamp
8. Allow request to proceed

**Session Cleanup:**
- Automatic cleanup runs every 5 minutes
- Removes expired sessions from memory
- Removes sessions exceeding idle timeout
- Logs cleanup statistics

---

## 8. Audit & Monitoring

### 8.1 Audit Log Structure

Every security-relevant action is logged with the following information:

```typescript
{
  id: "uuid",
  staff memberId: "staff member-uuid or null",
  action: "LOGIN_SUCCESS | LOGIN_FAILED | MFA_FAILED | etc.",
  description: "Detailed description of the action",
  resource: "auth | staff member | transaction | etc.",
  resourceId: "ID of affected resource",
  ipAddress: "Client IP address",
  staff memberAgent: "Client browser/device info",
  status: "success | failed | warning",
  metadata: {
    // Additional context-specific data
    attemptCount: 3,
    lockoutTriggered: false,
    mfaUsed: true,
    location: {
      country: "Ghana",
      city: "Accra"
    }
  },
  createdAt: "2025-01-15T10:30:00Z"
}
```

### 8.2 Logged Events

**Authentication Events:**
- LOGIN_SUCCESS
- LOGIN_FAILED
- LOGOUT
- LOGOUT_ALL
- MFA_ENABLED
- MFA_DISABLED
- MFA_VERIFIED
- MFA_FAILED
- PASSWORD_CHANGED
- PASSWORD_RESET_REQUESTED
- PASSWORD_RESET_COMPLETED

**Super Admin Events:**
- SUPER_ADMIN_LOGIN_SUCCESS
- SUPER_ADMIN_LOGIN_FAILED
- SUPER_ADMIN_MFA_FAILED
- SUPER_ADMIN_IP_BLOCKED
- SUPER_ADMIN_GEO_BLOCKED
- SUPER_ADMIN_GEO_UNKNOWN
- SUPER_ADMIN_SESSION_TERMINATED
- SUPER_ADMIN_SESSION_REPLACED

**Security Events:**
- ACCOUNT_LOCKED
- ACCOUNT_UNLOCKED
- SUSPICIOUS_LOGIN_ACTIVITY
- RATE_LIMIT_EXCEEDED
- UNAUTHORIZED_ACCESS_ATTEMPT

**Staff Management Events:**
- STAFF_INITIATE
- STAFF_CREATE
- STAFF_UPDATE
- STAFF_DEACTIVATE
- STAFF_REACTIVATE

### 8.3 Real-Time Monitoring

**Alerts Triggered For:**

1. **Critical Severity:**
   - Super Admin account lockout
   - Multiple failed MFA attempts
   - Login from unauthorized country
   - Login from unauthorized IP
   - Suspicious activity patterns detected

2. **High Severity:**
   - Account locked due to failed attempts
   - Password reset for Super Admin
   - MFA disabled (regular staff member only)
   - Multiple failed login attempts

3. **Medium Severity:**
   - Login from new device
   - Login from new location
   - Password expired
   - Session timeout

### 8.4 Reporting & Analysis

**Daily Reports:**
- Failed login attempts by staff member
- Failed login attempts by IP
- Geographic distribution of logins
- MFA usage statistics
- Session duration statistics

**Weekly Reports:**
- Security incidents summary
- Locked accounts report
- Super Admin activity review
- Suspicious activity patterns

**Monthly Reports:**
- Comprehensive security audit
- Compliance metrics
- Staff access patterns
- Recommendations for policy updates

---

### 9.3 API Endpoints

**Authentication Endpoints:**
```
POST   /api/auth/initiate-staff member         # Initiate staff member signup
POST   /api/auth/verify-token           # Verify signup token
POST   /api/auth/signup                 # Complete staff member registration
POST   /api/auth/login                  # Login
POST   /api/auth/logout                 # Logout
POST   /api/auth/logout-all             # Logout from all devices
POST   /api/auth/refresh                # Refresh access token
GET    /api/auth/me                     # Get current staff member
```

**MFA Endpoints:**
```
POST   /api/auth/mfa/setup              # Generate TOTP secret
POST   /api/auth/mfa/enable             # Enable MFA with verification
POST   /api/auth/mfa/disable            # Disable MFA
POST   /api/auth/mfa/verify             # Verify MFA code
POST   /api/auth/mfa/regenerate-backup  # Regenerate backup codes
```

**Admin Endpoints:**
```
GET    /api/admin/sessions              # View active sessions
DELETE /api/admin/sessions/:id          # Terminate session
GET    /api/admin/audit-logs            # View audit logs
POST   /api/admin/unlock-account        # Unlock locked account
```

---

## 10. Security Policies & Configuration

### 10.1 Password Policy

```javascript
const PASSWORD_POLICY = {
  minLength: 12,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: true,
  expiryDays: 90,
  preventReuse: 5,              // Cannot reuse last 5 passwords
  maxAge: 90 * 24 * 60 * 60 * 1000,  // 90 days in milliseconds
};
```

### 10.2 Account Lockout Policy

```javascript
const LOCKOUT_POLICY = {
  regularStaffs: {
    maxFailedAttempts: 5,
    lockoutDuration: 30 * 60 * 1000,  // 30 minutes
    autoUnlock: true,
  },
  superAdmins: {
    maxFailedAttempts: 3,
    lockoutDuration: 60 * 60 * 1000,  // 60 minutes
    autoUnlock: true,
    notifySecurityTeam: true,
  },
};
```

### 10.3 Session Policy

```javascript
const SESSION_POLICY = {
  regularStaffs: {
    accessTokenExpiry: '15m',
    refreshTokenExpiry: '7d',
    maxSessionDuration: 2 * 60 * 60 * 1000,    // 2 hours
    idleTimeout: 15 * 60 * 1000,                // 15 minutes
    maxConcurrentSessions: 5,
  },
  superAdmins: {
    accessTokenExpiry: '30m',
    refreshTokenExpiry: '1d',
    maxSessionDuration: 30 * 60 * 1000,         // 30 minutes
    idleTimeout: 10 * 60 * 1000,                // 10 minutes
    maxConcurrentSessions: 1,
  },
};
```

### 10.4 Security Policies

```javascript
// SECURITY POLICIES
export const SUPER_ADMIN_SECURITY_POLICY = {
  // MFA Requirements
  mfaRequired: false, // Set to true in production
  requireHardwareKey: false, // Set to true when you implement YubiKey

  // IP Restrictions
  ipWhitelistEnabled: false,
  allowedIPs: [
    '127.0.0.1', // Localhost for testing
    // '203.0.113.10',
    // '198.51.100.5',
  ],

  // Geographic Restrictions
  geoRestrictionEnabled: true,
  allowedCountries: ['GH', 'US', 'GB'], // Ghana, USA, UK
  blockVPNs: false, // Set to true in production

  // Session Management
  maxSessionDuration: 30 * 60 * 1000, // 30 minutes
  idleTimeout: 10 * 60 * 1000, // 10 minutes
  maxConcurrentSessions: 1,

  // Security
  requireReauthForCritical: true,
  reauthValidityWindow: 5 * 60 * 1000, // 5 minutes
};

export const NORMAL_STAFF_SECURITY_POLICY = {
  // Time Restrictions
  businessHoursOnly: false, // Set to true in production
  allowedHours: { start: 8, end: 18 }, // 8 AM - 6 PM
  allowedDays: [1, 2, 3, 4, 5], // Monday-Friday (0=Sunday, 6=Saturday)
  timezone: 'Africa/Accra',
};
```

### 10.5 Rate Limiting Policy

```javascript
const RATE_LIMIT_POLICY = {
  login: {
    windowMs: 15 * 60 * 1000,     // 15 minutes
    maxAttempts: 10,               // 10 attempts per IP
    message: 'Too many login attempts. Please try again later.',
  },
  mfa: {
    windowMs: 15 * 60 * 1000,     // 15 minutes
    maxAttempts: 5,                // 5 MFA attempts per staff member
    message: 'Too many MFA attempts. Please try again later.',
  },
  passwordReset: {
    windowMs: 60 * 60 * 1000,     // 1 hour
    maxAttempts: 3,                // 3 reset requests per email
    message: 'Too many password reset requests. Please try again later.',
  },
};
```

---

## End of Documentation

**Document Version:** 1.0  
**Last Updated:** October 25, 2025  
**Classification:** Internal - Confidential  
**Prepared By:** Sahabia Yakubu - Co-Engineer  
**Reviewed By:** Team