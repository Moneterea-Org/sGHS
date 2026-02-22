# Pending Withdrawals – Backend Integration

The frontend uses **mock data** for pending withdrawals until the backend exposes an API. This file describes the data shape and suggested endpoints so the backend can drop in.

## Environment

- Set `NEXT_PUBLIC_USE_MOCK_WITHDRAWALS=false` when the real API is ready.

## Data shape (TypeScript)

```ts
interface PendingWithdrawal {
  id: string;
  cryptoAmount: number | string;   // sGHS amount
  fiatAmount?: number;              // GHS amount user will receive
  status: "PENDING" | "AWAITING_SGHS" | "SGHS_RECEIVED" | "PENDING_APPROVAL" | "APPROVED" | "BURNING" | "BURNED" | "PAYOUT_INITIATED";
  payoutReference?: string;
  description?: string;
  fiatAccount?: {
    accountName: string;
    provider: string;
    type: "BANK" | "MOMO";
  };
  createdAt: string;   // ISO 8601
  receivedAt?: string;
  completedAt?: string;
  burnedAt?: string;
}
```

## Suggested endpoints

1. **List pending withdrawals**  
   - `GET /api/transactions/redeem/redemptions?status=PENDING&status=AWAITING_SGHS&status=SGHS_RECEIVED&status=PENDING_APPROVAL&status=APPROVED&status=BURNING&status=BURNED&status=PAYOUT_INITIATED`  
   - Or: `GET /api/withdrawals/pending`  
   - Response: `{ withdrawals: PendingWithdrawal[] }` or `{ redemptions: PendingWithdrawal[] }`

2. **Single withdrawal (optional)**  
   - `GET /api/transactions/redeem/redemptions/:id` or `GET /api/withdrawals/pending/:id`  
   - Response: `PendingWithdrawal`

Mock data lives in `pending-withdrawals.ts` and can be replaced by switching off the mock env and implementing the above.
