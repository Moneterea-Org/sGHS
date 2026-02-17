# Security Settings - Backend Integration Guide

## Overview

This page implements the Security & Authentication settings management interface. Currently uses mock data, ready to connect to backend when endpoints are available.

## Backend Endpoints Required

### 1. Get Security Settings
- **Endpoint**: `GET /api/settings/security`
- **Authentication**: Required (cookie-based)
- **Response**: `SecuritySettings` object

### 2. Update Security Settings
- **Endpoint**: `PUT /api/settings/security`
- **Authentication**: Required (cookie-based)
- **Request Body**: `UpdateSecuritySettingsDto`
- **Response**: Updated `SecuritySettings` object

## Connection Steps

### Step 1: Update Server Service

File: `src/services/settings/security.server.ts`

Uncomment the API call code in `getSettings()` method:

```typescript
const cookieStore = await cookies();
const cookieHeader = cookieStore
  .getAll()
  .map((cookie) => `${cookie.name}=${cookie.value}`)
  .join("; ");

const response = await fetch(`${API_BASE_URL}/settings/security`, {
  method: "GET",
  headers: {
    "Content-Type": "application/json",
    Cookie: cookieHeader,
  },
  cache: "no-store",
});

if (!response.ok) {
  if (response.status === 401) {
    throw new Error("Unauthorized");
  }
  throw new Error(`Failed to fetch security settings: ${response.statusText}`);
}

return await response.json();
```

Remove the mock data return statement.

### Step 2: Update Client Service

File: `src/services/settings/security.service.ts`

Uncomment the API call code in both `getSettings()` and `updateSettings()` methods:

```typescript
// In getSettings()
const response = await axios.get<SecuritySettings>(
  `${API_BASE_URL}/settings/security`
);
return response.data;

// In updateSettings()
const response = await axios.put<SecuritySettings>(
  `${API_BASE_URL}/settings/security`,
  data
);
return response.data;
```

Remove the mock data code.

### Step 3: Verify Types Match

Ensure backend response matches `SecuritySettings` interface:
- File: `src/types/settings/security.ts`

## Current Implementation

- ✅ Server-side data fetching (with mock data)
- ✅ Client-side form with React Hook Form
- ✅ Zod validation
- ✅ Save/Update functionality
- ✅ Change tracking
- ✅ Toast notifications
- ✅ Loading states
- ✅ Error handling

## Settings Categories

1. **JWT Configuration** - Token expiry settings
2. **Password Policies** - Complexity and lockout settings
3. **MFA Configuration** - Multi-factor authentication requirements
4. **IP Validation** - Session IP validation
5. **Account Lockout** - Lockout policies
6. **API Key Encryption** - Read-only encryption key display

## Notes

- Sensitive fields (encryption keys, secrets) are masked in the UI
- Some settings may require application restart (noted in UI)
- All changes are logged and require proper permissions

