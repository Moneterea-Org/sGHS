# Cleanup Cron Configuration

The cleanup service uses environment variables to configure cron schedules for automatic maintenance tasks.

## Environment Variables

Add these variables to your `.env` file to customize cleanup schedules:

```bash
# Login Attempts Cleanup - Remove old failed login attempts (90-day retention)
CLEANUP_LOGIN_ATTEMPTS_CRON=0 0 * * *

# Audit Logs Cleanup - Remove old audit logs (1-year retention, excluding critical actions)
CLEANUP_AUDIT_LOGS_CRON=0 0 * * 0

# Expired Refresh Tokens - Remove expired refresh tokens
CLEANUP_REFRESH_TOKENS_CRON=0 * * * *

# Signup Tokens Cleanup - Remove expired and used signup tokens
CLEANUP_SIGNUP_TOKENS_CRON=0 1 * * *

# Recent Activities Cleanup - Remove activities older than 30 days
CLEANUP_RECENT_ACTIVITIES_CRON=0 3 * * *

# Failed Login Reset - Reset failed login counters after 24 hours
CLEANUP_FAILED_LOGIN_RESET_CRON=0 */6 * * *

# Password Expiry Notifications - Send password expiry warnings
CLEANUP_PASSWORD_EXPIRY_CRON=0 9 * * *

# Orphaned Documents Cleanup - Remove documents from deactivated staff
CLEANUP_ORPHANED_DOCUMENTS_CRON=0 3 * * 6

# Database Optimization - Run VACUUM ANALYZE for database maintenance
CLEANUP_DATABASE_OPTIMIZE_CRON=0 5 1 * *

# Staff Anonymization - Anonymize deactivated staff data after 2 years
CLEANUP_ANONYMIZE_STAFF_CRON=0 4 1 * *
```

## Cron Expression Format

The cron expressions follow the standard format:
```
* * * * *
│ │ │ │ │
│ │ │ │ └─ Day of week (0-6, Sunday = 0)
│ │ │ └─── Month (1-12)
│ │ └───── Day of month (1-31)
│ └─────── Hour (0-23)
└───────── Minute (0-59)
```

## Common Examples

- `0 0 * * *` - Daily at midnight
- `0 */6 * * *` - Every 6 hours
- `0 0 * * 0` - Weekly on Sunday
- `0 0 1 * *` - Monthly on the 1st
- `0 * * * *` - Every hour

## Default Values

If not specified, the system uses these defaults:
- Login attempts: Daily at midnight
- Audit logs: Weekly on Sunday
- Refresh tokens: Every hour
- Signup tokens: Daily at 1 AM
- Recent activities: Daily at 3 AM
- Failed login reset: Every 6 hours
- Password expiry: Daily at 9 AM
- Orphaned documents: Weekly on Saturday
- Database optimize: Monthly on the 1st
- Staff anonymization: Monthly on the 1st

## Viewing Current Settings

You can view the current cleanup schedules in the admin panel at:
**Settings > Cleanup Schedules**

## Applying Changes

After updating environment variables, restart the application for changes to take effect.

```bash
# Restart the application
npm run start:prod
# or
pm2 restart your-app
```