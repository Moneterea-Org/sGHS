# Secure Session-Based Authentication Strategy

This document outlines the **`SessionStrategy`** used for authenticating users via secure, server-side sessions within the NestJS application. This non-JWT approach leverages opaque session identifiers to provide enhanced security controls, instant session revocation, and a robust audit trail.

-----

## Strategy Overview: `session`

The application uses the Passport-Custom strategy named **`session`**. This approach is favored over traditional JWTs for session management due to the inherent benefits of server-side state:

  * **Instant Revocation:** Sessions can be killed immediately upon a security event (e.g., password change or suspicious activity).
  * **Reduced Client Exposure:** The only value saved on the client is the opaque session identifier, not full user data.
  * **Enhanced Auditability:** All session activity and security events are logged centrally.

| Feature | Description |
| :--- | :--- |
| **Name** | `session` (Used in `@UseGuards(AuthGuard('session'))`) |
| **Token Type** | Opaque, cryptographically secure Session ID. |
| **Session ID Name** | **`_sghs_userId`** (Custom name to obscure its purpose). |
| **Storage** | Stored on the **Server** (Database/Redis) with the ID held in an **`HttpOnly` Cookie** on the client. |

-----

## Session Configuration & Lifecycle

The strategy implements both a sliding window timeout and an absolute timeout to manage security and user experience.

| Constant | Value (ms) | Duration | Purpose |
| :--- | :--- | :--- | :--- |
| **`SESSION_DURATION`** | `30 * 60 * 1000` | 30 minutes | **Sliding Window Timeout:** The session is extended by this amount on *every* successful request. |
| **`ABSOLUTE_TIMEOUT`** | `12 * 60 * 60 * 1000` | 12 hours | **Maximum Lifetime:** Forces re-authentication after this duration, regardless of activity, to mitigate session exposure risk. |

### Client-Side Security (HttpOnly Cookie)

The session ID is delivered to the client via an HTTP cookie. To prevent **Cross-Site Scripting (XSS)** attacks from reading the session ID, the cookie **must** be set with the **`HttpOnly`** flag.

The `HttpOnly` flag ensures that client-side JavaScript cannot access the cookie's value, which satisfies the goal of protecting the session ID from the user's local code environment.

### Session Extension (`extendSession`)

On successful validation of an active session, the `extendSession` method is executed to maintain the user's logged-in status. This updates two fields in the database:

1.  `lastActivityAt` is set to the current time.
2.  `expiresAt` is set to `NOW() + SESSION_DURATION`.

-----

## Core Security Validation Checks

The **`validate`** method is executed on every authenticated request and performs a series of sequential checks for session integrity and security.

### 1\. Timeliness and Integrity Checks

  * **Extraction:** Looks for the **`_sghs_userId`** cookie value.
  * **Database Lookup:** Retrieves the full session record from the database.
  * **Inactivity Check:** Compares the session's `expiresAt` against the current time.
  * **Revocation Check:** Confirms the `isActive` flag is `true`.
  * **Absolute Timeout Check:** Confirms the session has not exceeded the **`ABSOLUTE_TIMEOUT`** limit since the last activity.

### 2\. Account Status Checks

The strategy ensures the associated account is still valid before granting access:

  * User account is retrieved and must exist.
  * User status must be **`ACTIVE`**.
  * User account must not be marked as **`accountLocked`** or **`deactivatedAt`**.
  * A failure in any of these checks results in session invalidation and an `UnauthorizedException`.

### 3\. Anti-Hijacking Measures

| Check | Rationale | Action on Failure |
| :--- | :--- | :--- |
| **IP Address Mismatch** | High-confidence detection of session token theft. The token is being used from an IP address different from the one recorded at login. | **Block Access & Invalidate Session** immediately via `handleSuspiciousActivity`. Logs a **HIGH** severity audit event. |
| **User Agent Mismatch** | Low-to-medium confidence detection of session token theft (can be triggered by browser updates). | **Log Suspicious Activity** via `logSuspiciousActivity`. Access is generally **NOT BLOCKED**. Logs a **MEDIUM** severity audit event for monitoring. |

### Session Invalidaton (`invalidateSession`)

This function provides the instant revocation capability by atomically updating the database:

```sql
UPDATE sessions 
SET "isActive" = false, "terminatedAt" = NOW()
WHERE id = $1
```

This is triggered by security violations, session expiration, and explicit user logout.