# Idempotency Key & Notes Flow Trace

## Current Flow (With Issues)

### Frontend: pending-mint-actions-cell.tsx
```tsx
// What the component sends:
approveMint.mutate({
  mintId: mint.id,
  idempotencyKey: idempotencyKeys.approve,    // ✅ Generated UUID
  notes: confirmNotes || undefined,             // ✅ User notes (but not used!)
});
```

### Issue #1: Hook doesn't accept notes parameter
**File**: `/admin/frontend-v2/src/hooks/use-mints.ts`
```tsx
export function useApproveMint() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { mintId: string; idempotencyKey: string }) =>
      //                    ☝️ NO NOTES FIELD!
      mintsApi.approveMint(body),
    // ...
  });
}
```
**Problem**: Hook type only accepts `mintId` and `idempotencyKey`, but component tries to pass `notes`.

### Issue #2: API endpoint doesn't exist
**File**: `/admin/frontend-v2/src/lib/api/mints.ts`
```tsx
export const mintsApi = {
  approveMint: (body: ApproveMintRequest) =>
    apiClient.post<ApproveMintResponse>(`/mints/${mintId}/approve`, body)
    //                                    ☝️ ENDPOINT DOESN'T EXIST
    .then((r) => r.data),
};
```
**Problem**: Frontend is calling `/mints/{mintId}/approve` but backend only has:
- POST `/transactions/token/mint`
- GET `/transactions/token/mints`
- GET `/transactions/token/mints/:id`

### Issue #3: Component references undefined `mintId`
**File**: `/admin/frontend-v2/src/lib/api/mints.ts` (line 176)
```tsx
apiClient.post<ApproveMintResponse>(`/mints/${mintId}/approve`, body)
                                          ☝️ UNDEFINED!
// Should be:
apiClient.post<ApproveMintResponse>(`/transactions/token/mint`, body)
```

---

## Correct Flow (What Should Happen)

```
┌─────────────────────────────┐
│ Frontend Component          │
│ pending-mint-actions-cell   │
└──────────────┬──────────────┘
               │ Sends: { mintId, idempotencyKey, notes }
               ▼
┌─────────────────────────────┐
│ Hook: useApproveMint()      │
│ (needs to accept notes)     │
└──────────────┬──────────────┘
               │ Calls: mintsApi.approveMint()
               ▼
┌─────────────────────────────┐
│ API: mints.ts               │
│ POST /transactions/token/mint
│ (with correct body fields)  │
└──────────────┬──────────────┘
               │ HTTP POST with { mintId, idempotencyKey, notes }
               ▼
┌─────────────────────────────┐
│ Backend Controller          │
│ token-transactions.controller.ts
│ POST /transactions/token/mint
└──────────────┬──────────────┘
               │ Validates idempotencyKey
               │ Extracts notes for audit
               ▼
┌─────────────────────────────┐
│ Service: TokenTransactionService
│ mintSGHS()                  │
└──────────────┬──────────────┘
               │ Uses idempotencyKey for idempotency
               │ Stores notes in metadata/audit log
               ▼
┌─────────────────────────────┐
│ Database                    │
│ TokenTransaction record     │
│ with metadata including     │
│ notes and reference         │
└─────────────────────────────┘
```

---

## Required Fixes

### Fix #1: Update DTO to include notes
**File**: `/admin/backend/src/token-transactions/dto/token-tx.dto.ts`
```tsx
export class MintSGHSDto {
  @IsString()
  @IsNotEmpty()
  mintId: string;

  @IsString()
  @IsNotEmpty()
  idempotencyKey: string;

  @IsString()
  @IsOptional()
  notes?: string;  // ← ADD THIS
}
```

### Fix #2: Update API types and implementation
**File**: `/admin/frontend-v2/src/lib/api/mints.ts`
```tsx
export interface ApproveMintRequest {
  mintId: string;
  idempotencyKey: string;
  notes?: string;  // ← ADD THIS
}

export const mintsApi = {
  approveMint: (body: ApproveMintRequest) =>
    apiClient.post<ApproveMintResponse>(
      `/transactions/token/mint`,  // ← CORRECT ENDPOINT
      body
    ).then((r) => r.data),
};
```

### Fix #3: Update hook to accept notes
**File**: `/admin/frontend-v2/src/hooks/use-mints.ts`
```tsx
export function useApproveMint() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { 
      mintId: string; 
      idempotencyKey: string;
      notes?: string;  // ← ADD THIS
    }) =>
      mintsApi.approveMint(body),
    // ...
  });
}
```

### Fix #4: Update controller to pass notes
**File**: `/admin/backend/src/token-transactions/token-transactions.controller.ts`
```tsx
async mintSGHS(
  @CurrentStaffId() staffId: string,
  @Body() body: MintSGHSDto,
  @Req() req: Request,
) {
  if (!body.idempotencyKey) {
    throw new BadRequestException('Idempotency key is required');
  }

  return this.tokenTransactionService.mintSGHS(
    staffId,
    body.mintId,
    {
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
      notes: body.notes,  // ← ADD THIS
    },
    String(body.idempotencyKey),
  );
}
```

### Fix #5: Update service to handle notes
**File**: `/admin/backend/src/token-transactions/token-transactions.service.ts`
```tsx
// In mintSGHS signature
async mintSGHS(
  staffId: string,
  mintId: string,
  auditInfo: AuditInfo & { notes?: string },  // ← Include notes
  idempotencyKey: string,
) {
  // Later, when creating transaction metadata:
  metadata: {
    ledgerEntryId: ledgerEntry.id,
    chainName: validation.chainConfig.name,
    userEmail: validation.user.email,
    notes: auditInfo.notes,  // ← STORE NOTES
    balanceBefore,
    balanceAfter,
  } as unknown as Prisma.InputJsonValue,
}
```

---

## Data Flow Summary

| Stage | Data | Status |
|-------|------|--------|
| Frontend sends | `{ mintId, idempotencyKey, notes }` | ❌ Component sends it, but hook rejects it |
| Hook receives | `{ mintId, idempotencyKey }` | ❌ Doesn't accept notes |
| API endpoint | POST `/mints/{id}/approve` | ❌ Wrong endpoint (doesn't exist) |
| Backend expects | POST `/transactions/token/mint` | ✅ Correct |
| Backend DTO | `{ mintId, idempotencyKey }` | ❌ Missing notes field |
| Service receives | `{ ..., notes?, ... }` | ❌ Not passed from controller |
| Database stores | metadata with notes | ❌ Notes never reach database |

---

## Testing the Flow

Once fixes are applied, test with:

```bash
# Frontend component sends:
{
  mintId: "mint-123",
  idempotencyKey: "mint-approve-mint-123-a1b2c3d4",
  notes: "Verification complete, signature verified"
}

# Should reach backend as:
POST /transactions/token/mint
{
  mintId: "mint-123",
  idempotencyKey: "mint-approve-mint-123-a1b2c3d4",
  notes: "Verification complete, signature verified"
}

# Stored in database as:
TokenTransaction {
  id: "...",
  reference: "mint-approve-mint-123-a1b2c3d4",
  metadata: {
    notes: "Verification complete, signature verified",
    // ... other fields
  },
  // idempotent retry with same key returns same transaction
}
```
