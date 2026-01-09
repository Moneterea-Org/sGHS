# Permission System Migration Guide

## 📚 Table of Contents
1. [Overview](#overview)
2. [What Changed](#what-changed)
3. [Benefits](#benefits)
4. [New Architecture](#new-architecture)
5. [How to Use](#how-to-use)
6. [Adding New Permissions](#adding-new-permissions)
7. [Validation & Safety](#validation--safety)
8. [Troubleshooting](#troubleshooting)
9. [Migration Checklist](#migration-checklist)

---

## Overview

The permission system has been refactored from a **manual, string-based approach** to a **centralized, type-safe registry pattern**. This eliminates permission drift and provides compile-time safety.

### Before (Old System)
```typescript
// Controller
@Permissions('payment_account.create')  // ❌ String - no validation

// Seed file (separate location)
export const systemPermissions = [
  {
    name: 'Create Payment Account',
    value: 'payment_account.create',  // ❌ Easy to forget
    // ...
  }
];
```

**Problems:**
- ✗ Easy to add routes without adding to seed
- ✗ Typos only caught at runtime
- ✗ No autocomplete
- ✗ Manual synchronization required

### After (New System)
```typescript
// permission-registry.ts (SINGLE SOURCE OF TRUTH)
export const PERMISSIONS = {
  PAYMENT_ACCOUNT_CREATE: 'payment_account.create',
};

export const PERMISSION_DEFINITIONS = [
  {
    name: 'Create Payment Account',
    value: PERMISSIONS.PAYMENT_ACCOUNT_CREATE,  // ✅ Uses same constant
    // ...
  }
];

// Controller
import { PERMISSIONS } from 'src/permissions/permission-registry';

@Permissions(PERMISSIONS.PAYMENT_ACCOUNT_CREATE)  // ✅ Type-safe!
```

**Benefits:**
- ✓ Zero drift - impossible to forget
- ✓ Compile-time errors for typos
- ✓ IDE autocomplete
- ✓ Refactoring safe
- ✓ Validation script catches issues

---

## What Changed

### 1. **New File Structure**

```
admin/backend/
├── src/
│   ├── permissions/
│   │   └── permission-registry.ts      ← NEW: Single source of truth
│   ├── @database/seeds/
│   │   └── permissions.seed.ts         ← UPDATED: Now imports from registry
│   └── bootstrap/
│       └── bootstrap.service.ts        ← UPDATED: Imports from registry
├── scripts/
│   ├── validate-permissions.js         ← NEW: Validation script
│   └── update-controllers-permissions.js ← NEW: Migration helper
├── .husky/
│   └── pre-commit                      ← NEW: Pre-commit validation
└── package.json                        ← UPDATED: Added validation script
```

### 2. **All Controllers Updated**

All 19 controllers now use `PERMISSIONS` constants instead of strings:

```typescript
// Old
@Permissions('staff.create')

// New
import { PERMISSIONS } from 'src/permissions/permission-registry';
@Permissions(PERMISSIONS.STAFF_CREATE)
```

### 3. **Validation Pipeline**

```
Developer adds route → TypeScript validates constant exists →
Pre-commit validates no string permissions → Build validates →
Runtime enforces permissions
```

---

## Benefits

### 1. **Zero Permission Drift**
**Before:** Developer adds `@Permissions('new.feature')`, forgets to add to seed → Permission fails at runtime

**After:** Developer tries `@Permissions(PERMISSIONS.NEW_FEATURE)` → TypeScript error if not in registry → Must add to registry first

### 2. **Compile-Time Safety**
```typescript
// Typo - caught immediately by TypeScript!
@Permissions(PERMISSIONS.STAFF_CREAT)  // ❌ Error: Property 'STAFF_CREAT' does not exist

// Correct
@Permissions(PERMISSIONS.STAFF_CREATE)  // ✅ Autocomplete shows this
```

### 3. **Refactoring Safety**
```typescript
// Rename permission.read → permission.view_all in ONE place
export const PERMISSIONS = {
  PERMISSION_READ: 'permission.view_all',  // Changed here
};

// All 15+ usages automatically updated!
```

### 4. **Automatic Validation**
```bash
$ npm run validate:permissions

✅ SUCCESS: All permission validations passed!
   ✓ 63 permissions in registry
   ✓ 55 unique permissions used
   ✓ 0 string-based permissions found
   ✓ 0 undefined permission constants
```

---

## New Architecture

### Permission Registry (`src/permissions/permission-registry.ts`)

```typescript
// 1. Define constants
export const PERMISSIONS = {
  STAFF_CREATE: 'staff.create',
  STAFF_READ: 'staff.read',
  // ... all permissions
} as const;

// 2. Define metadata for seeding
export const PERMISSION_DEFINITIONS = [
  {
    name: 'Create Staff',
    value: PERMISSIONS.STAFF_CREATE,
    resource: 'staff',
    action: 'create',
    description: 'Create new staff accounts',
    category: 'Staff Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  // ... all permission metadata
];

// 3. Helper functions
export function getAllPermissionValues() { ... }
export function getPermissionsByCategory() { ... }
```

### Usage Flow

```
permission-registry.ts
    ↓
    ├→ Controllers import PERMISSIONS constants
    ├→ Seeds import PERMISSION_DEFINITIONS
    ├→ Bootstrap service imports PERMISSION_DEFINITIONS
    └→ Validation script validates consistency
```

---

## How to Use

### In Controllers

```typescript
import { Controller, Get, Post } from '@nestjs/common';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { PERMISSIONS } from 'src/permissions/permission-registry';

@Controller('staff')
export class StaffController {
  @Post()
  @Permissions(PERMISSIONS.STAFF_CREATE)  // ✅ Type-safe constant
  createStaff() { ... }

  @Get()
  @Permissions(PERMISSIONS.STAFF_READ)  // ✅ Autocomplete works!
  getAllStaff() { ... }

  @Get(':id')
  @Permissions(PERMISSIONS.STAFF_READ, PERMISSIONS.ROLE_READ)  // ✅ Multiple permissions
  getStaffDetails() { ... }
}
```

### Autocomplete in VSCode

Type `PERMISSIONS.` and you'll see all available permissions:

```
PERMISSIONS.STAFF_CREATE
PERMISSIONS.STAFF_READ
PERMISSIONS.STAFF_UPDATE
PERMISSIONS.PAYMENT_ACCOUNT_CREATE
... (full list)
```

---

## Adding New Permissions

### Step-by-Step Process

#### 1. Add to Permission Registry

Edit `src/permissions/permission-registry.ts`:

```typescript
export const PERMISSIONS = {
  // ... existing permissions

  // Your new permission
  USER_EXPORT_DATA: 'user.export_data',
} as const;
```

#### 2. Add Metadata

In the same file, add to `PERMISSION_DEFINITIONS`:

```typescript
export const PERMISSION_DEFINITIONS = [
  // ... existing definitions

  {
    name: 'Export User Data',
    value: PERMISSIONS.USER_EXPORT_DATA,
    resource: 'user',
    action: 'export_data',
    description: 'Export user data for GDPR compliance',
    category: 'User Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
];
```

#### 3. Use in Controller

```typescript
import { PERMISSIONS } from 'src/permissions/permission-registry';

@Get('users/:id/export')
@Permissions(PERMISSIONS.USER_EXPORT_DATA)
async exportUserData(@Param('id') id: string) {
  // ...
}
```

#### 4. Validate

```bash
npm run validate:permissions
```

#### 5. Seed Database

```bash
npm run seed:permissions
```

### Best Practices

**✅ DO:**
- Use descriptive constant names (`STAFF_PASSWORD_RESET`, not `RESET_PW`)
- Follow naming convention: `RESOURCE_ACTION[_SCOPE]`
- Set appropriate risk levels (Low/Medium/High)
- Write clear descriptions
- Add to correct category

**❌ DON'T:**
- Use string permissions directly in controllers
- Create permissions without metadata
- Skip validation step
- Use generic names (`DO_THING`)

---

## Validation & Safety

### Validation Script

```bash
# Run manually
npm run validate:permissions

# Runs automatically on:
npm run build  # Pre-build hook
git commit     # Pre-commit hook
```

### What It Checks

1. **No string-based permissions in controllers**
   ```typescript
   @Permissions('staff.create')  // ❌ FAILS validation
   @Permissions(PERMISSIONS.STAFF_CREATE)  // ✅ PASSES
   ```

2. **All constants have metadata**
   ```typescript
   PERMISSIONS.NEW_PERM: 'new.perm',  // ❌ FAILS if no metadata entry
   ```

3. **No undefined constants used**
   ```typescript
   @Permissions(PERMISSIONS.NONEXISTENT)  // ❌ TypeScript error
   ```

4. **Reports unused permissions** (warning only)

### Pre-Commit Hook

Located at `.husky/pre-commit`:

```bash
#!/usr/bin/env sh
echo "🔍 Running permission validation..."
npm run validate:permissions

if [ $? -ne 0 ]; then
  echo "❌ Permission validation failed. Please fix the errors before committing."
  exit 1
fi
```

**Prevents commits with:**
- String-based permissions
- Undefined constants
- Missing metadata

---

## Troubleshooting

### Error: "String-based permissions found"

**Problem:**
```typescript
@Permissions('staff.create')  // ❌ Using string
```

**Solution:**
```typescript
import { PERMISSIONS } from 'src/permissions/permission-registry';
@Permissions(PERMISSIONS.STAFF_CREATE)  // ✅ Use constant
```

---

### Error: "Permission constants used but not defined"

**Problem:**
```typescript
@Permissions(PERMISSIONS.MY_NEW_PERMISSION)
// But MY_NEW_PERMISSION doesn't exist in registry
```

**Solution:**
1. Add to `PERMISSIONS` object in `permission-registry.ts`
2. Add metadata to `PERMISSION_DEFINITIONS` array
3. Run `npm run validate:permissions`

---

### TypeScript Error: "Property does not exist"

**Problem:**
```typescript
@Permissions(PERMISSIONS.TYPO_HERE)
// Error: Property 'TYPO_HERE' does not exist on type ...
```

**Solution:**
Check the constant name. Use autocomplete (`PERMISSIONS.`) to see available options.

---

### Warning: "Permissions defined but not used"

This is informational only. Some permissions may be:
- Used in services/guards (not controllers)
- Reserved for future use
- Used in tests

No action needed unless it's truly unused.

---

### Build Fails with Permission Validation

**Problem:**
```bash
npm run build
> prebuild
> npm run validate:permissions

❌ FAILURE: Permission validation failed!
```

**Solution:**
1. Read the error output carefully
2. Fix reported issues
3. Run `npm run validate:permissions` to verify
4. Try build again

---

## Migration Checklist

### For Existing Code

- [x] All controllers updated to use `PERMISSIONS` constants
- [x] Seed file imports from registry
- [x] Bootstrap service imports from registry
- [x] Validation script created
- [x] Pre-commit hook installed
- [x] Package.json scripts updated
- [x] All permissions have metadata
- [x] Validation passes

### For New Features

When adding a new protected route:

- [ ] Add permission constant to `PERMISSIONS` object
- [ ] Add metadata to `PERMISSION_DEFINITIONS` array
- [ ] Import `PERMISSIONS` in your controller
- [ ] Use `@Permissions(PERMISSIONS.YOUR_CONSTANT)`
- [ ] Run `npm run validate:permissions`
- [ ] Run `npm run seed:permissions`
- [ ] Test the route with appropriate role

---

## Quick Reference

### Files to Know

| File | Purpose |
|------|---------|
| `src/permissions/permission-registry.ts` | **SINGLE SOURCE OF TRUTH** - Add all permissions here |
| `src/@database/seeds/permissions.seed.ts` | Imports from registry and seeds DB |
| `scripts/validate-permissions.js` | Validation script (auto-runs) |
| `.husky/pre-commit` | Pre-commit hook |

### Commands

| Command | Purpose |
|---------|---------|
| `npm run validate:permissions` | Check for permission issues |
| `npm run seed:permissions` | Seed permissions to database |
| `npm run build` | Validates permissions before building |

### Permission Categories

- Permission Management (3)
- Role Management (5)
- Staff Management (7)
- Audit & Compliance (5)
- Document Management (1)
- Transaction Management (9)
- Payment Account Management (5)
- Limits Management (4)
- Client Management (4)
- KYC Management (1)
- Email Template Management (4)
- Auth Policy Management (3)
- Redemption Management (8)
- System Management (1)

**Total: 63 permissions**

---

## Support

If you encounter issues:

1. **Check this guide** first
2. **Run validation**: `npm run validate:permissions`
3. **Check console output** for specific errors
4. **Review examples** in existing controllers
5. **Check the permission registry** for available constants

---

## Example: Complete Flow

```typescript
// 1. Add to permission-registry.ts
export const PERMISSIONS = {
  // ...
  INVOICE_GENERATE: 'invoice.generate',
};

export const PERMISSION_DEFINITIONS = [
  // ...
  {
    name: 'Generate Invoice',
    value: PERMISSIONS.INVOICE_GENERATE,
    resource: 'invoice',
    action: 'generate',
    description: 'Generate invoices for completed transactions',
    category: 'Transaction Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
];

// 2. Use in controller
import { PERMISSIONS } from 'src/permissions/permission-registry';

@Controller('invoices')
export class InvoiceController {
  @Post('generate/:transactionId')
  @Permissions(PERMISSIONS.INVOICE_GENERATE)
  async generateInvoice(@Param('transactionId') id: string) {
    // Implementation
  }
}

// 3. Validate
$ npm run validate:permissions
✅ SUCCESS: All permission validations passed!

// 4. Seed
$ npm run seed:permissions

// 5. Test!
```

---

**Last Updated:** January 2026
**System Version:** 2.0.0 (Centralized Registry)
