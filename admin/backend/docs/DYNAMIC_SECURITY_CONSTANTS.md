# Dynamic Security Constants Implementation

## Overview

All hardcoded security constants have been refactored to be dynamically loaded from the `SecurityPolicy` database model. This allows administrators to adjust security settings without code changes.

## Changes Made

### Before (Hardcoded):
```typescript
private readonly MAX_FAILED_ATTEMPTS = 5;
private readonly LOCKOUT_DURATION_MINUTES = 30;
private readonly PASSWORD_EXPIRY_DAYS = 90;
private readonly MAX_SESSIONS_PER_USER = 5;
private readonly SUPER_ADMIN_MAX_FAILED_ATTEMPTS = 3;
```

### After (Dynamic):
```typescript
// Default fallback values (used if policy not found)
private readonly DEFAULT_MAX_FAILED_ATTEMPTS = 5;
private readonly DEFAULT_SUPER_ADMIN_MAX_FAILED_ATTEMPTS = 3;
private readonly DEFAULT_LOCKOUT_DURATION_MINUTES = 30;
private readonly DEFAULT_PASSWORD_EXPIRY_DAYS = 90;
private readonly DEFAULT_MAX_SESSIONS_PER_USER = 5;
```

## Implementation Details

### 1. Policy Caching
- Policies are cached in memory for 5 minutes to reduce database queries
- Cache is automatically cleared when expired
- `clearPolicyCache()` method available for manual cache invalidation

### 2. Helper Methods

#### `getMaxFailedAttempts(policyType)`
- Returns `maxFailedLoginAttempts` from SecurityPolicy
- Supports both `SUPER_ADMIN` and `NORMAL_STAFF` policies
- Falls back to defaults if policy not found

#### `getLockoutDurationMinutes(policyType)`
- Returns `accountLockDurationMinutes` from SecurityPolicy
- Falls back to 30 minutes default

#### `getPasswordExpiryDays(policyType)`
- Returns `passwordExpiryDays` from SecurityPolicy
- Returns default if value is 0 or null (0 = no expiry)

#### `getMaxConcurrentSessions(policyType)`
- Returns `maxConcurrentSessions` from SecurityPolicy
- Falls back to 5 sessions default

### 3. Database Schema Mapping

The SecurityPolicy model fields map to the constants as follows:

| Constant | SecurityPolicy Field | Default |
|----------|---------------------|---------|
| `MAX_FAILED_ATTEMPTS` | `maxFailedLoginAttempts` | 5 |
| `SUPER_ADMIN_MAX_FAILED_ATTEMPTS` | `maxFailedLoginAttempts` (SUPER_ADMIN policy) | 3 |
| `LOCKOUT_DURATION_MINUTES` | `accountLockDurationMinutes` | 30 |
| `PASSWORD_EXPIRY_DAYS` | `passwordExpiryDays` | 90 |
| `MAX_SESSIONS_PER_USER` | `maxConcurrentSessions` | 5 |

## Usage Examples

### Updating Security Policies

You can now update security settings via the database:

```typescript
// Update NORMAL_STAFF policy
await prisma.securityPolicy.update({
  where: { type: 'NORMAL_STAFF' },
  data: {
    maxFailedLoginAttempts: 10,        // Increase from 5 to 10
    accountLockDurationMinutes: 60,    // Increase from 30 to 60 minutes
    passwordExpiryDays: 180,           // Increase from 90 to 180 days
    maxConcurrentSessions: 10,         // Increase from 5 to 10
  },
});

// Update SUPER_ADMIN policy
await prisma.securityPolicy.update({
  where: { type: 'SUPER_ADMIN' },
  data: {
    maxFailedLoginAttempts: 5,        // Stricter than normal staff
    accountLockDurationMinutes: 120,   // Longer lockout for super admin
    passwordExpiryDays: 60,            // More frequent password changes
    maxConcurrentSessions: 1,         // Only one session at a time
  },
});
```

### Cache Management

```typescript
// Clear cache manually (e.g., after policy update)
authService.clearPolicyCache();

// Policies will be reloaded on next access
```

## Benefits

1. **No Code Changes Required**: Security settings can be adjusted via database
2. **Role-Based Configuration**: Different settings for SUPER_ADMIN vs NORMAL_STAFF
3. **Performance Optimized**: 5-minute cache reduces database queries
4. **Safe Fallbacks**: Defaults ensure system works even if policies are missing
5. **Real-Time Updates**: Changes take effect within 5 minutes (cache TTL)

## Migration Notes

### Existing Behavior
- If SecurityPolicy records don't exist, system uses defaults
- This maintains backward compatibility

### Recommended Setup
1. Ensure `NORMAL_STAFF` SecurityPolicy exists in database
2. Optionally create `SUPER_ADMIN` SecurityPolicy for stricter controls
3. Configure values according to your security requirements

### Example Initialization

```sql
-- Create NORMAL_STAFF policy with defaults
INSERT INTO security_policies (id, type, "maxFailedLoginAttempts", "accountLockDurationMinutes", "passwordExpiryDays", "maxConcurrentSessions")
VALUES (
  gen_random_uuid(),
  'NORMAL_STAFF',
  5,
  30,
  90,
  5
);

-- Create SUPER_ADMIN policy with stricter defaults
INSERT INTO security_policies (id, type, "maxFailedLoginAttempts", "accountLockDurationMinutes", "passwordExpiryDays", "maxConcurrentSessions")
VALUES (
  gen_random_uuid(),
  'SUPER_ADMIN',
  3,
  60,
  60,
  1
);
```

## Testing

### Verify Dynamic Loading
1. Update a SecurityPolicy value in database
2. Wait 5 minutes (or clear cache manually)
3. Trigger the relevant security check
4. Verify new value is used

### Verify Fallbacks
1. Delete SecurityPolicy record
2. Trigger security check
3. Verify default value is used
4. System should continue functioning

## Performance Considerations

- **Cache Hit**: ~0ms (in-memory lookup)
- **Cache Miss**: ~5-10ms (database query)
- **Cache TTL**: 5 minutes (configurable via `CACHE_TTL`)

For high-traffic scenarios, consider:
- Reducing cache TTL for more frequent updates
- Using Redis for distributed caching
- Implementing cache invalidation webhooks

## Future Enhancements

1. **Environment Variable Overrides**: Allow env vars to override database values
2. **Real-Time Cache Invalidation**: Webhook/event-based cache clearing
3. **Audit Logging**: Log when security policy values are used
4. **Validation**: Ensure policy values are within acceptable ranges

