# Security Audit Report - Authentication System

## Executive Summary

This audit identified **15 critical and high-severity vulnerabilities** in the authentication system, ranging from disabled security checks to session management flaws. Several security features are commented out, leaving the system vulnerable to session hijacking, unauthorized access, and privilege escalation.

---

## Critical Vulnerabilities

### 1. **Session Expiry Check Disabled** ⚠️ CRITICAL

**Location:** `SessionStrategy.ts:119-124`

**Issue:** The session expiry validation is completely commented out, allowing expired sessions to remain valid indefinitely.

```119:124:admin/backend/src/sucurity-guards/strategies/SessionStrategy.ts
    // Check 2: Session expired (with grace period to avoid race conditions)
    // const expiryWithGrace = new Date(session.expiresAt.getTime() + 5000); // 5 second grace
    // if (expiryWithGrace < currentTime) {
    //   await this.invalidateSession(session.id);
    //   throw new UnauthorizedException('Session expired');
    // }
```

**Impact:** Users can continue using sessions indefinitely after they expire, bypassing session timeout security controls.

**Recommendation:** Uncomment and fix the expiry check. Consider using a smaller grace period (1-2 seconds) or remove it entirely.

---

### 2. **Session Invalidation Disabled on Account Lock/Deactivation** ⚠️ CRITICAL

**Location:** `SessionStrategy.ts:138, 143, 150, 196`

**Issue:** When staff accounts are deactivated, locked, or have invalid status, sessions are NOT invalidated. Users can continue using their sessions even after account termination.

```137:154:admin/backend/src/sucurity-guards/strategies/SessionStrategy.ts
    if (!staff || staff.deactivatedAt) {
      // await this.invalidateSession(session.id);
      throw new UnauthorizedException('Staff account not found');
    }

    if (staff.status !== 'ACTIVE') {
      // await this.invalidateSession(session.id);
      throw new UnauthorizedException(
        `Account is ${staff.status}. Please contact support.`,
      );
    }

    if (staff.accountLocked) {
      // await this.invalidateSession(session.id);
      throw new UnauthorizedException(
        'Account is locked. Please contact support.',
      );
    }
```

**Impact:**

- Locked accounts can still access the system
- Deactivated accounts remain active
- Security incidents cannot be immediately mitigated

**Recommendation:** Uncomment `invalidateSession()` calls and ensure sessions are immediately terminated when accounts are locked/deactivated.

---

### 3. **Wrong Session Model in Logout Function** ⚠️ CRITICAL

**Location:** `auth.service.ts:1192`

**Issue:** The logout function attempts to update `prisma.session` (user sessions) instead of `prisma.staffSession` (staff sessions), causing logout to fail silently.

```1187:1200:admin/backend/src/auth/auth.service.ts
  async logout(_sghs_staffId: string, request: Request, response: Response) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    if (_sghs_staffId) {
      // Invalidate session in database
      await this.prisma.session.update({
        where: { id: _sghs_staffId },
        data: {
          isActive: false,
          terminatedAt: new Date(),
          terminationReason: 'logout',
        },
      });
```

**Impact:** Logout does not actually invalidate sessions. Users remain authenticated even after logging out.

**Recommendation:** Change `prisma.session` to `prisma.staffSession`.

---

### 4. **Wrong Session Model in Concurrent Session Limit** ⚠️ CRITICAL

**Location:** `auth.service.ts:753-774`

**Issue:** The `enforceConcurrentSessionLimit` function queries `prisma.session` instead of `prisma.staffSession`.

```752:775:admin/backend/src/auth/auth.service.ts
  private async enforceConcurrentSessionLimit(userId: string): Promise<void> {
    const activeSessions = await this.prisma.session.count({
      where: { userId, isActive: true },
    });

    if (activeSessions >= this.MAX_SESSIONS_PER_USER) {
      // Terminate oldest session
      const oldestSession = await this.prisma.session.findFirst({
        where: { userId, isActive: true },
        orderBy: { lastActivityAt: 'asc' },
      });

      if (oldestSession) {
        await this.prisma.session.update({
          where: { id: oldestSession.id },
          data: {
            isActive: false,
            terminatedAt: new Date(),
            terminationReason: 'concurrent_session_limit',
          },
        });
      }
    }
  }
```

**Impact:** Concurrent session limits are not enforced for staff, allowing unlimited concurrent sessions.

**Recommendation:** Change all `prisma.session` references to `prisma.staffSession` and update field names (`userId` → `staffId`).

---

### 5. **Wrong Session Model in Logout All Devices** ⚠️ CRITICAL

**Location:** `auth.service.ts:1248`

**Issue:** `logoutAllDevices` uses `prisma.session` instead of `prisma.staffSession`.

```1246:1256:admin/backend/src/auth/auth.service.ts
    if (staff) {
      // Invalidate all active sessions for the staff member
      await this.prisma.session.updateMany({
        where: { userId: staff.id, isActive: true },
        data: {
          isActive: false,
          terminatedAt: new Date(),
          terminationReason: 'logout_all',
        },
      });
```

**Impact:** "Logout all devices" functionality does not work, leaving all sessions active.

**Recommendation:** Change to `prisma.staffSession` and use `staffId` instead of `userId`.

---

## High Severity Vulnerabilities

### 6. **IP Validation Disabled by Default** ⚠️ HIGH

**Location:** `SessionStrategy.ts:160-171`

**Issue:** IP address validation is disabled unless `ENABLE_IP_VALIDATION` environment variable is set to `'true'`. This allows session hijacking from different IPs.

```156:171:admin/backend/src/sucurity-guards/strategies/SessionStrategy.ts
    // Check 4: IP address validation (with normalization for proxy/load balancer)
    // DISABLED by default - enable only if you control the network
    const normalizedSessionIp = this.normalizeIp(session.ipAddress);
    if (
      process.env.ENABLE_IP_VALIDATION === 'true' &&
      normalizedSessionIp !== requestIp
    ) {
      // await this.handleSuspiciousActivity(
      //   session,
      //   requestIp,
      //   'IP address mismatch',
      // );
      throw new UnauthorizedException(
        'Session security violation detected. Please log in again.',
      );
    }
```

**Impact:** Stolen session cookies can be used from any IP address without detection.

**Recommendation:**

- Enable IP validation by default in production
- Use a whitelist approach for known proxy/load balancer IPs
- Log IP mismatches even if not blocking (for monitoring)

---

### 7. **User Agent Validation Only Logs, Doesn't Block** ⚠️ HIGH

**Location:** `SessionStrategy.ts:173-190`

**Issue:** User agent changes are logged but not blocked, allowing session hijacking with different browsers.

```173:190:admin/backend/src/sucurity-guards/strategies/SessionStrategy.ts
    // Check 5: User agent validation (relaxed - only major changes)
    // Don't block on minor version changes
    const sessionUABase = this.extractUserAgentBase(session.userAgent);
    const requestUABase = this.extractUserAgentBase(requestUserAgent);

    if (sessionUABase !== requestUABase) {
      // Log but don't block - could be browser update
      await this.logSuspiciousActivity(
        session.staffId,
        session.id,
        'User agent changed significantly',
        {
          original: session.userAgent,
          current: requestUserAgent,
          currentIp: requestIp,
        },
      );
    }
```

**Impact:** Session hijacking with different browsers goes undetected and unblocked.

**Recommendation:**

- Block on user agent mismatch (after normalizing)
- Or require re-authentication on significant changes
- Consider device fingerprinting as additional validation

---

### 8. **Session Extension Before Validation Completes** ⚠️ HIGH

**Location:** `SessionStrategy.ts:68`

**Issue:** Session is extended (`extendSession`) immediately after basic validation, but before all security checks complete. If validation fails later, the session has already been extended.

```64:68:admin/backend/src/sucurity-guards/strategies/SessionStrategy.ts
    // Validate session integrity
    await this.validateSession(session, request);

    // Extend session on activity (do this AFTER validation passes)
    await this.extendSession(_sghs_staffId);
```

**Note:** While the comment says "AFTER validation passes", if `validateSession` throws an exception, the session extension still happens if the exception is caught elsewhere.

**Impact:** Invalid sessions may be extended, wasting resources and potentially allowing continued access.

**Recommendation:** Ensure `extendSession` only runs if all validation checks pass. Consider moving it to the end of the `validate` method after all checks.

---

### 9. **Suspicious Activity Handler Commented Out** ⚠️ HIGH

**Location:** `SessionStrategy.ts:163, 265-301`

**Issue:** The `handleSuspiciousActivity` function is completely commented out, including session invalidation on security violations.

```163:170:admin/backend/src/sucurity-guards/strategies/SessionStrategy.ts
      // await this.handleSuspiciousActivity(
      //   session,
      //   requestIp,
      //   'IP address mismatch',
      // );
      throw new UnauthorizedException(
        'Session security violation detected. Please log in again.',
      );
```

**Impact:** When security violations are detected, sessions are not invalidated, allowing attackers to retry.

**Recommendation:** Uncomment and implement `handleSuspiciousActivity` to immediately invalidate sessions on security violations.

---

### 10. **Insecure Cookie Configuration** ⚠️ HIGH

**Location:** `session-auth.guard.ts:30`, `auth.service.ts:745`

**Issue:**

- `sameSite: 'none'` is hardcoded in the guard (line 30), which requires `secure: true` but increases CSRF risk
- Domain is hardcoded to `'sghs.so'` which may not work in all environments
- Cookie settings differ between guard and service

```25:34:admin/backend/src/sucurity-guards/guards/session-auth.guard.ts
  private refreshSessionCookie(response: Response, sessionId: string): void {
    response.cookie('_sghs_staffId', sessionId, {
      httpOnly: true,
      secure: true,
      // sameSite: 'lax',
      sameSite: 'none',
      domain: 'sghs.so',
      maxAge: this.COOKIE_MAX_AGE, // Refresh cookie max age
      path: '/',
    });
  }
```

**Impact:**

- CSRF vulnerability if not properly protected
- Cookie may not work in development/staging environments
- Inconsistent security settings

**Recommendation:**

- Use environment-based configuration for `sameSite` and `domain`
- Default to `'lax'` for same-site requests, use `'none'` only when necessary
- Ensure `secure: true` when `sameSite: 'none'`
- Use consistent cookie settings across all cookie operations

---

## Medium Severity Vulnerabilities

### 11. **MFA Session Token Not Indexed for Lookup** ⚠️ MEDIUM

**Location:** `auth.service.ts:1696`

**Issue:** MFA session lookup uses `findFirst` without an index on the `token` field, potentially causing performance issues and race conditions.

```1695:1699:admin/backend/src/auth/auth.service.ts
    const dbMfaData: MfaSessionData | null =
      await this.prisma.staffMfaSession.findFirst({
        where: { token: tempToken, expiresAt: { gt: new Date() } },
      });
```

**Recommendation:** Add a unique index on the `token` field in the `StaffMfaSession` model schema.

---

### 12. **Session Extension Failure Silently Ignored** ⚠️ MEDIUM

**Location:** `SessionStrategy.ts:242-245`

**Issue:** Session extension failures are caught and logged but don't affect the request. This could lead to sessions expiring unexpectedly.

```234:245:admin/backend/src/sucurity-guards/strategies/SessionStrategy.ts
    try {
      await this.prisma.staffSession.update({
        where: { id: _sghs_staffId },
        data: {
          expiresAt: newExpiry,
          lastActivityAt: now,
        },
      });
    } catch (error) {
      // Log but don't throw - session extension failure shouldn't break the request
      console.error('Failed to extend session:', error);
    }
```

**Impact:** Sessions may expire unexpectedly if database updates fail, causing user frustration.

**Recommendation:**

- Consider retry logic for transient failures
- Monitor and alert on extension failures
- Consider making extension non-blocking but track failures

---

### 13. **No Rate Limiting on Login Endpoints** ⚠️ MEDIUM

**Location:** `auth.controller.ts:104-136`, `auth.service.ts:1624-1657`

**Issue:** While there's in-memory tracking of login attempts, there's no actual rate limiting middleware. The `trackLoginAttempt` and `detectSuspiciousActivity` functions exist but may not be sufficient.

**Impact:** Brute force attacks are possible, especially distributed attacks.

**Recommendation:**

- Implement proper rate limiting middleware (e.g., `@nestjs/throttler`)
- Use Redis for distributed rate limiting
- Implement CAPTCHA after multiple failed attempts

---

### 14. **In-Memory Session Tracking Not Persistent** ⚠️ MEDIUM

**Location:** `auth.service.ts:52-63`

**Issue:** Login attempts and active sessions are tracked in-memory, which will be lost on server restart and won't work in multi-instance deployments.

```52:63:admin/backend/src/auth/auth.service.ts
  // In-memory session tracking (consider Redis for production)
  private activeSessions = new Map<
    string,
    {
      staffId: string;
      sessionId: string;
      loginAt: Date;
      lastActivity: Date;
      ipAddress: string;
      userAgent: string;
      isSuperAdmin: boolean;
    }
  >();
```

**Impact:**

- Security tracking lost on restart
- Won't work in horizontal scaling scenarios
- Rate limiting ineffective across instances

**Recommendation:** Migrate to Redis or database-backed tracking for production.

---

### 15. **Password Comparison Timing Attack Risk** ⚠️ MEDIUM

**Location:** `auth.service.ts:523, 542, 560, 804, 826, 853, 882`

**Issue:** While `bcrypt.compare` is used (which is constant-time), the code flow may still leak information through timing differences in error paths.

**Impact:** Potential information leakage about account existence and status.

**Recommendation:**

- Ensure consistent error messages
- Consider using constant-time comparison utilities
- Review error handling to prevent timing attacks

---

## Additional Security Concerns

### 16. **Missing CSRF Protection**

**Issue:** With `sameSite: 'none'`, CSRF protection should be implemented but no CSRF tokens or middleware are visible.

**Recommendation:** Implement CSRF protection (tokens or double-submit cookies).

---

### 17. **Device Fingerprint Not Validated**

**Location:** `SessionStrategy.ts:97`, `auth.service.ts:690`

**Issue:** Device fingerprints are created and stored but never validated during session validation.

**Recommendation:** Add device fingerprint validation to detect session hijacking.

---

### 18. **Session ID Generation**

**Location:** `SessionStrategy.ts:339-342`, `auth.service.ts:718-720`

**Good:** Session IDs use `crypto.randomBytes(32)` which is cryptographically secure. ✅

---

## Priority Fix Recommendations

### Immediate (Critical):

1. ✅ Uncomment and fix session expiry validation
2. ✅ Uncomment session invalidation on account lock/deactivation
3. ✅ Fix `logout()` to use `staffSession` instead of `session`
4. ✅ Fix `enforceConcurrentSessionLimit()` to use `staffSession`
5. ✅ Fix `logoutAllDevices()` to use `staffSession`

### Short-term (High):

6. ✅ Enable IP validation by default
7. ✅ Implement user agent validation blocking
8. ✅ Uncomment and fix `handleSuspiciousActivity`
9. ✅ Fix cookie configuration inconsistencies
10. ✅ Move session extension after all validations

### Medium-term (Medium):

11. ✅ Add MFA token index
12. ✅ Implement proper rate limiting
13. ✅ Migrate to Redis for session tracking
14. ✅ Add device fingerprint validation
15. ✅ Implement CSRF protection

---

## Testing Recommendations

1. **Session Expiry Test:** Verify sessions are invalidated after expiry time
2. **Account Lock Test:** Verify sessions are invalidated when account is locked
3. **Logout Test:** Verify sessions are actually invalidated on logout
4. **Concurrent Session Test:** Verify session limits are enforced
5. **IP Validation Test:** Verify sessions are blocked from different IPs
6. **User Agent Test:** Verify sessions are blocked with different user agents
7. **CSRF Test:** Verify CSRF attacks are prevented

---

## Summary

The authentication system has a solid foundation with good practices (secure session ID generation, HTTP-only cookies, MFA support), but **critical security features are disabled or incorrectly implemented**. The most urgent issues are:

1. Session expiry not enforced
2. Sessions not invalidated on account lock/deactivation
3. Wrong database models used in logout and session management functions

These issues must be addressed immediately before production deployment.
