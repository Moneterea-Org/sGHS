# Login Logic Analysis

**Date:** Comprehensive Security & Logic Review  
**Status:** Multiple Issues Identified

## Executive Summary

The login logic is well-structured with good security practices, but several **critical issues** and **improvements** have been identified:

- ⚠️ **3 Critical Issues** (Security & Logic)
- ⚠️ **5 High Priority Issues** (Security & Performance)
- ⚠️ **6 Medium Priority Issues** (Code Quality & Edge Cases)

---

## 🔴 Critical Issues

### 1. **Race Condition in Failed Login Attempts** ⚠️ CRITICAL

**Location:** `normalStaffLogin()` lines 578-622, `superAdminLogin()` lines 910-960

**Issue:** Multiple concurrent login attempts can bypass lockout limits due to race conditions.

**Problem:**

```typescript
// Thread 1: Reads failedLoginAttempts = 4
// Thread 2: Reads failedLoginAttempts = 4 (before Thread 1 updates)
// Thread 1: Updates to 5, locks account
// Thread 2: Updates to 5, locks account (but should have been blocked)
```

**Current Code:**

```typescript
const failedAttempts = staff.failedLoginAttempts + 1;
const shouldLock = failedAttempts >= maxAttempts;

await this.prisma.staff.update({
  where: { id: staff.id },
  data: {
    failedLoginAttempts: failedAttempts,
    accountLocked: shouldLock,
  },
});
```

**Fix Required:**

```typescript
// Use atomic increment with conditional update
const result = await this.prisma.staff.update({
  where: {
    id: staff.id,
    // Only update if not already locked
    accountLocked: false,
  },
  data: {
    failedLoginAttempts: { increment: 1 },
  },
  select: { failedLoginAttempts: true },
});

const maxAttempts = await this.getMaxFailedAttempts('NORMAL_STAFF');
if (result.failedLoginAttempts >= maxAttempts) {
  await this.prisma.staff.update({
    where: { id: staff.id },
    data: { accountLocked: true },
  });
}
```

**Impact:** Attackers can bypass account lockout by making concurrent requests.

---

### 2. **Password Verification Before Account Status Checks** ⚠️ CRITICAL

**Location:** `normalStaffLogin()` lines 537-575, `superAdminLogin()` lines 830-905

**Issue:** Password is verified BEFORE checking if account is locked/deactivated in some MFA paths.

**Problem Flow:**

1. Account gets locked
2. Attacker tries login with correct password
3. Password is verified (expensive bcrypt operation)
4. Then account lock is checked
5. This leaks information about password correctness

**Current Code:**

```typescript
// MFA path - password checked before lock check
isPasswordValid = await bcrypt.compare(password, staff.password);
if (!isPasswordValid) {
  throw new UnauthorizedException('Invalid credentials');
}
// Account lock check happens later...
```

**Fix Required:** Move all account status checks (lock, deactivation, expiry) BEFORE password verification.

**Impact:** Information leakage and unnecessary computation.

---

### 3. **MFA Session Not Invalidated After Failed Attempts** ⚠️ CRITICAL

**Location:** `verifyMfa()` lines 1036-1072

**Issue:** MFA sessions remain valid after failed MFA code attempts, allowing brute force attacks.

**Current Code:**

```typescript
const isValid = await this.mfaService.verifyTOTP(staff.id, mfaCode);
if (!isValid) throw new UnauthorizedException('Invalid MFA code');
// MFA session is NOT invalidated or rate-limited
```

**Fix Required:**

```typescript
// Track MFA attempts per session
// Invalidate after X failed attempts
// Add rate limiting for MFA verification
```

**Impact:** Brute force attacks on MFA codes are possible.

---

## 🟠 High Priority Issues

### 4. **Suspicious Activity Check After Staff Lookup** ⚠️ HIGH

**Location:** `initLogin()` line 436

**Issue:** `detectSuspiciousActivity` is called AFTER staff is found, leaking account existence.

**Current Code:**

```typescript
if (!staff) {
  throw new UnauthorizedException('Invalid credentials');
}
// ...
await this.detectSuspiciousActivity(ipAddress, staff.id);
```

**Problem:** If staff doesn't exist, suspicious activity check never runs. This allows attackers to probe for valid emails without triggering detection.

**Fix Required:** Track suspicious activity for ALL login attempts, not just valid accounts.

---

### 5. **Inconsistent Error Messages** ⚠️ HIGH

**Location:** Multiple locations

**Issue:** Different error messages reveal different information, enabling user enumeration.

**Examples:**

- `'Invalid credentials'` - Generic (good)
- `'Account is ${staff.status}'` - Reveals account exists (bad)
- `'MFA is required...'` - Reveals account exists and MFA status (bad)

**Fix Required:** Use consistent, generic error messages that don't leak information.

---

### 6. **No Rate Limiting on Login Endpoint** ⚠️ HIGH

**Location:** `auth.controller.ts:104-136`

**Issue:** While `trackLoginAttempt` exists, there's no actual rate limiting middleware.

**Current:** In-memory tracking only (lost on restart, doesn't scale)

**Fix Required:** Implement proper rate limiting middleware (e.g., `@nestjs/throttler`)

---

### 7. **MFA Session Expiry Check Race Condition** ⚠️ HIGH

**Location:** `verifyMfa()` line 1047

**Issue:** Time-of-check to time-of-use (TOCTOU) vulnerability.

**Current Code:**

```typescript
if (!mfaSession || mfaSession.expiresAt < new Date()) {
  throw new UnauthorizedException('Invalid or expired MFA session');
}
// ... time passes ...
// MFA session might expire here
const isValid = await this.mfaService.verifyTOTP(...);
```

**Fix Required:** Check expiry again after verification, or use database constraints.

---

### 8. **Password Verification Timing Attack Risk** ⚠️ HIGH

**Location:** Multiple locations

**Issue:** While bcrypt.compare is constant-time, the code flow may still leak timing information.

**Current:** Different code paths for MFA vs non-MFA, different error messages

**Fix Required:** Ensure consistent execution paths and error messages.

---

## 🟡 Medium Priority Issues

### 9. **Code Duplication in MFA Logic** ⚠️ MEDIUM

**Location:** `normalStaffLogin()` lines 530-575, `superAdminLogin()` lines 827-905

**Issue:** MFA logic is duplicated between normal and super admin login.

**Fix Required:** Extract MFA verification logic into a shared method.

---

### 10. **Business Hours Check After Password Verification** ⚠️ MEDIUM

**Location:** `normalStaffLogin()` line 521

**Issue:** Business hours are checked AFTER tracking login attempt, but should be checked earlier.

**Current Flow:**

1. Track login attempt (line 518)
2. Check business hours (line 521)
3. Verify password

**Better Flow:**

1. Check business hours
2. Track login attempt
3. Verify password

---

### 11. **Super Admin Status Check Logic** ⚠️ MEDIUM

**Location:** `initLogin()` lines 429-433

**Issue:** Super admin check relies on role name string comparison, which is fragile.

**Current Code:**

```typescript
const isSuperAdmin =
  staff.status === 'ACTIVE' &&
  staff.role?.type === 'System' &&
  staff.role?.name === 'Super Administrator';
```

**Better:** Use a boolean flag or enum on the role model.

---

### 12. **Lockout Expiration Logic Issue** ⚠️ MEDIUM

**Location:** `initLogin()` lines 446-478

**Issue:** Lockout expiration uses `lastLogin` timestamp, which may not accurately reflect when lockout started.

**Current Code:**

```typescript
const lockoutStartTime =
  staff.lastLogin?.getTime() ?? Date.now() - lockoutDurationMinutes * 60 * 1000;
```

**Problem:** `lastLogin` might be from a successful login before lockout, not when lockout started.

**Fix Required:** Add `lockedAt` timestamp field to track when account was locked.

---

### 13. **MFA Session Cleanup** ⚠️ MEDIUM

**Location:** `createMfaSession()` line 1690

**Issue:** MFA sessions are not cleaned up after successful login or expiration.

**Fix Required:** Delete MFA sessions after successful verification or implement cleanup job.

---

### 14. **Inconsistent Audit Logging** ⚠️ MEDIUM

**Location:** Multiple locations

**Issue:** Some operations log failures, others don't. Inconsistent audit trail.

**Examples:**

- Failed password attempts: ✅ Logged
- Failed MFA attempts: ❌ Not logged
- Business hours violation: ❌ Not logged
- IP whitelist violation: ✅ Logged

**Fix Required:** Log all security-relevant events consistently.

---

## 📊 Flow Analysis

### Current Login Flow

```
initLogin()
├── Find staff by email
├── Check if staff exists → throw if not
├── Determine if super admin
├── Check suspicious activity (only if staff exists) ⚠️
├── Check account status
├── Check account lockout
│   └── Auto-unlock if expired
├── Check password expiry
└── Route to:
    ├── superAdminLogin()
    │   ├── Track login attempt ✅
    │   ├── Validate IP whitelist
    │   ├── Validate geolocation
    │   ├── Check MFA requirement
    │   │   ├── If MFA required but not set up:
    │   │   │   └── Verify password → return MFA_SETUP_REQUIRED
    │   │   ├── If MFA required and set up:
    │   │   │   └── Verify password → create MFA session → return MFA_REQUIRED
    │   │   └── If MFA optional but enabled:
    │   │       └── Verify password → create MFA session → return MFA_REQUIRED
    │   └── If no MFA:
    │       ├── Verify password
    │       ├── Handle failed attempts (race condition ⚠️)
    │       └── Create session
    │
    └── normalStaffLogin()
        ├── Track login attempt ✅
        ├── Validate business hours
        ├── Check MFA requirement (same logic as super admin)
        └── If no MFA:
            ├── Verify password
            ├── Handle failed attempts (race condition ⚠️)
            └── Create session

verifyMfa()
├── Retrieve MFA session
├── Check expiry
├── Find staff
├── Verify MFA code (no rate limiting ⚠️)
└── finalizeLogin()
    ├── Reset failed attempts
    ├── Update last login
    ├── Create session
    └── Set cookie
```

### Recommended Flow

```
initLogin()
├── Track login attempt (for ALL attempts, not just valid accounts)
├── Find staff by email
├── Check suspicious activity (for ALL attempts)
├── If staff exists:
│   ├── Determine if super admin
│   ├── Check account status (BEFORE password verification)
│   ├── Check account lockout (BEFORE password verification)
│   │   └── Auto-unlock if expired
│   ├── Check password expiry (BEFORE password verification)
│   └── Route to login handler
└── If staff doesn't exist:
    └── Throw generic error (don't reveal account existence)

loginHandler()
├── Check role-specific restrictions (business hours, IP, geo)
├── Verify password (ONLY after all checks pass)
├── Handle MFA logic
└── Create session (if no MFA or MFA passed)
```

---

## 🔧 Recommended Fixes Priority

### Immediate (Critical):

1. ✅ Fix race condition in failed login attempts (atomic updates)
2. ✅ Move account status checks BEFORE password verification
3. ✅ Add rate limiting and invalidation for MFA sessions

### Short-term (High):

4. ✅ Track suspicious activity for ALL login attempts
5. ✅ Standardize error messages (no information leakage)
6. ✅ Implement proper rate limiting middleware
7. ✅ Fix MFA session expiry race condition

### Medium-term:

8. ✅ Refactor MFA logic to reduce duplication
9. ✅ Add `lockedAt` timestamp field
10. ✅ Implement MFA session cleanup
11. ✅ Improve audit logging consistency

---

## 🧪 Testing Recommendations

### Security Tests:

1. **Race Condition Test:** Send 10 concurrent login requests with wrong password
2. **Timing Attack Test:** Measure response times for valid vs invalid accounts
3. **MFA Brute Force Test:** Attempt 100 MFA codes on same session
4. **Account Enumeration Test:** Try logging in with known vs unknown emails
5. **Lockout Bypass Test:** Concurrent requests during lockout period

### Functional Tests:

1. **MFA Flow:** Test all MFA scenarios (required, optional, not set up)
2. **Lockout Expiration:** Test auto-unlock after lockout period
3. **Business Hours:** Test login outside business hours
4. **IP Whitelist:** Test super admin login from unauthorized IP
5. **Geolocation:** Test super admin login from blocked country

---

## 📝 Code Quality Improvements

### 1. Extract MFA Logic

```typescript
private async handleMfaFlow(
  staff: StaffWithRole,
  password: string,
  policy: SecurityPolicy,
  ipAddress: string,
  userAgent: string,
): Promise<MfaFlowResult> {
  // Centralized MFA logic
}
```

### 2. Extract Password Verification

```typescript
private async verifyPasswordAndHandleFailures(
  staff: StaffWithRole,
  password: string,
  policyType: 'SUPER_ADMIN' | 'NORMAL_STAFF',
  ipAddress: string,
  userAgent: string,
): Promise<boolean> {
  // Atomic password verification with failure handling
}
```

### 3. Consistent Error Messages

```typescript
private readonly ERROR_MESSAGES = {
  INVALID_CREDENTIALS: 'Invalid credentials',
  ACCOUNT_LOCKED: 'Account is temporarily locked. Please try again later.',
  ACCOUNT_INACTIVE: 'Account is inactive. Please contact support.',
  // ... all errors
};
```

---

## ✅ Positive Aspects

1. ✅ Good separation of concerns (normal vs super admin)
2. ✅ Comprehensive audit logging
3. ✅ Dynamic security policy integration
4. ✅ MFA support with proper session management
5. ✅ IP and geolocation validation for super admin
6. ✅ Business hours enforcement
7. ✅ Password expiry checking
8. ✅ Auto-unlock after lockout expiration

---

## Summary

The login logic is **well-architected** but has **critical security vulnerabilities** that must be addressed:

- **Race conditions** allow bypassing lockout limits
- **Information leakage** through error messages and timing
- **MFA brute force** vulnerability
- **Missing rate limiting** on critical endpoints

**Priority:** Fix critical issues immediately before production deployment.
