# sGHS Redemption Flow Documentation

## Overview

This document describes the complete redemption flow for sGHS (stable Ghana Cedis) tokens. The redemption process allows users to convert their sGHS tokens back to Ghana Cedis (GHS) fiat currency.

## Architecture

The redemption system consists of two main components:

1. **Client Backend**: Handles user-facing redemption operations, blockchain monitoring, and token sweeping
2. **Admin Backend**: Handles approval workflows, token burning, and payout processing

## Status Flow

The redemption process follows a strict status progression:

```
AWAITING_SGHS
      |
      v (User sends tokens)
SGHS_RECEIVED
      |
      +--(Exact amount)--> APPROVED
      |
      +--(Mismatch >1%)--> Amount Review --> [ACCEPT/REJECT/REFUND] --> APPROVED
      |
      v (Admin burns tokens)
BURNING
      |
      v (Burn confirmed)
BURNED
      |
      v (Admin initiates payout)
PAYOUT_INITIATED
      |
      v (Admin completes payout)
COMPLETED
```

### Error States
- FAILED: Redemption failed at any stage
- REJECTED: Admin rejected the redemption
- CANCELLED: User cancelled the redemption

## Detailed Flow

### 1. Initialization (Client Backend)

**Endpoint**: `POST /api/transactions/redeem/initialize`

**Purpose**: User previews redemption details before committing

**Process**:
1. User provides: chainId, cryptoAmount, walletId, fiatAccountId
2. System validates:
   - User has sufficient sGHS balance (calculated from TokenTransaction aggregates)
   - Amount within KYC limits
   - Wallet and fiat account exist and are active
3. System calculates:
   - Processing fee (default 1%)
   - Fiat amount (cryptoAmount - processingFee)
4. Returns preview with fees, timeline, and confirmation details

**Balance Calculation**:
```
User Balance = SUM(TokenTransaction WHERE type='MINT' AND status='COMPLETED')
               - SUM(RedeemTransaction WHERE status IN ['COMPLETED', 'BURNED', 'PAYOUT_INITIATED', 'SGHS_RECEIVED', 'BURNING'])
```

### 2. Confirmation (Client Backend)

**Endpoint**: `POST /api/transactions/redeem/confirm`

**Purpose**: User confirms redemption and receives unique burn address

**Process**:
1. HD Wallet generates unique address for this redemption
2. Creates RedeemTransaction with status AWAITING_SGHS
3. Creates RedemptionAddress record with:
   - Unique HD wallet address
   - Derivation path
   - Expected amount
   - Status: PENDING
4. Returns burn address to user

**Important**: User must send exact amount to the provided address within the timeframe.

### 3. Blockchain Monitoring (Client Backend)

**Service**: `RedemptionSweeperService`

**Cron Jobs**:
- Every 30 seconds: Monitor pending addresses for incoming tokens
- Every 5 minutes: Sweep received tokens to main vault

**Amount Validation**:
- Tolerance: +/- 1% (0.01 tokens)
- If within tolerance: Automatically proceed to SGHS_RECEIVED
- If outside tolerance: Flag for admin review (requiresAdminReview: true)

**Overpayment Handling**:
- User sent more than expected (>1% difference)
- Tokens held at unique address
- Admin must review and decide:
  - ACCEPT: Accept full amount, proceed with redemption
  - REJECT: Cancel redemption, user must contact support
  - REFUND: Accept redemption, manual refund of excess required

**Underpayment Handling**:
- User sent less than expected (>1% difference)
- Admin must review and decide:
  - ACCEPT: Accept partial amount, proceed with reduced redemption
  - REJECT: Cancel redemption

### 4. Token Sweeping (Client Backend)

**Service**: `RedemptionSweeperService`

**Process**:
1. Identifies received tokens that passed validation
2. Transfers tokens from unique address to main vault
3. Updates RedemptionAddress status to SWEPT
4. Updates RedeemTransaction status to BURNING

**Note**: Tokens with amount mismatches are NOT swept until admin review is complete.

### 5. Admin Review (Admin Backend)

**Endpoint**: `POST /api/staff/redemptions/:id/review-amount-mismatch`

**Purpose**: Admin reviews and decides on amount mismatches

**Actions**:

#### ACCEPT
- Accept the received amount (over or under)
- Tokens will be swept on next cron run
- Redemption proceeds to APPROVED status

#### REJECT
- Cancel the redemption
- Update status to REJECTED
- User must contact support to recover tokens
- RedemptionAddress status set to EXPIRED

#### REFUND (Overpayment only)
- Accept the redemption
- Flag for manual refund of excess amount
- Admin must manually return excess tokens to user
- After refund, tokens are swept and redemption proceeds

### 6. Token Burning (Admin Backend)

**Endpoint**: `POST /api/staff/redemptions/:id/confirm`

**Purpose**: Admin burns tokens on the blockchain

**Process**:
1. Admin reviews redemption details
2. Admin executes burn transaction
3. System updates:
   - Status: BURNING (during transaction)
   - Status: BURNED (after confirmation)
   - burnTxHash recorded
   - burnedAt timestamp

**Security**: Burn is irreversible. Admin must verify all details before burning.

### 7. Payout Processing (Admin Backend)

**Endpoint**: `POST /api/staff/redemptions/:id/complete`

**Purpose**: Admin completes redemption by sending GHS to user

**Two-Step Process**:

#### Step 1: Initiate Payout
- Admin initiates fiat transfer to user's account
- System updates status to PAYOUT_INITIATED
- Records payoutReference and payoutDate

#### Step 2: Complete Payout
- Admin confirms successful transfer
- System updates status to COMPLETED
- Records completedAt timestamp
- Redemption is now complete

## Database Schema

### RedeemTransaction

| Field | Type | Description |
|-------|------|-------------|
| id | String (UUID) | Primary key |
| userId | String | User who initiated redemption |
| walletId | String | Source wallet |
| fiatAccountId | String | Destination fiat account |
| chainId | String | Blockchain chain ID |
| cryptoAmount | Decimal | Amount of sGHS to redeem |
| fiatAmount | Decimal | Amount of GHS to receive |
| fiatCurrency | String | Always 'GHS' |
| processingFee | Decimal | Fee deducted (default 1%) |
| exchangeRate | Decimal | 1.0 (1 sGHS = 1 GHS) |
| status | RedeemStatus | Current status in flow |
| userTxHash | String | Transaction hash from user to burn address |
| burnTxHash | String | Transaction hash of burn |
| payoutReference | String | Reference for fiat payout |
| receivedAt | DateTime | When tokens were detected |
| approvedAt | DateTime | When admin approved |
| burnedAt | DateTime | When tokens were burned |
| completedAt | DateTime | When payout completed |
| rejectedAt | DateTime | When redemption rejected |
| metadata | Json | Additional data including mismatch info |

### RedemptionAddress

| Field | Type | Description |
|-------|------|-------------|
| id | String (UUID) | Primary key |
| redemptionId | String | Foreign key to RedeemTransaction |
| chainId | String | Blockchain chain ID |
| address | String | Unique HD wallet address |
| derivationPath | String | HD wallet derivation path |
| expectedAmount | Decimal | Expected sGHS amount |
| receivedAmount | Decimal | Actual received amount |
| status | AddressStatus | PENDING, RECEIVED, SWEPT, FAILED, EXPIRED |
| txHash | String | Transaction hash of user deposit |
| blockNumber | Int | Block number of deposit |
| receivedAt | DateTime | When tokens were received |
| sweptAt | DateTime | When tokens were swept to vault |
| sweepTxHash | String | Transaction hash of sweep |

## Admin Frontend Pages

### Redemptions Section

1. **Initiated** (`/platform/redemptions/initiated`)
   - Status: AWAITING_SGHS
   - Shows: Redemptions waiting for user to send tokens
   - Actions: Archive old, view details

2. **Amount Review** (`/platform/redemptions/amount-review`)
   - Status: SGHS_RECEIVED + requiresAdminReview
   - Shows: Redemptions with amount mismatches
   - Actions: Accept, Reject, Refund

3. **Pending Approval** (`/platform/redemptions/burns`)
   - Status: SGHS_RECEIVED (exact match)
   - Shows: Redemptions ready for approval
   - Actions: Approve, Reject

4. **Approved** (`/platform/redemptions/approved`)
   - Status: APPROVED
   - Shows: Redemptions approved, awaiting burn
   - Actions: Burn tokens

5. **Burning** (`/platform/redemptions/burning`)
   - Status: BURNING
   - Shows: Redemptions currently being burned
   - Display: Progress indicator, transaction hash

6. **Payout** (`/platform/withdrawals/payout`)
   - Status: BURNED
   - Shows: Redemptions ready for payout
   - Actions: Initiate payout

7. **Payout Initiated** (`/platform/redemptions/payout-initiated`)
   - Status: PAYOUT_INITIATED
   - Shows: Payouts awaiting completion confirmation
   - Actions: Complete redemption

8. **Completed** (`/platform/withdrawals/completed`)
   - Status: COMPLETED
   - Shows: Successfully completed redemptions
   - Display: Archive view

9. **Failed** (`/platform/redemptions/failed`)
   - Status: FAILED
   - Shows: Failed redemptions
   - Actions: Retry, refund

10. **Rejected** (`/platform/redemptions/rejected`)
    - Status: REJECTED, CANCELLED
    - Shows: Rejected/cancelled redemptions
    - Display: Read-only with reasons

## API Endpoints

### Client Backend

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/transactions/redeem/initialize` | POST | Preview redemption |
| `/api/transactions/redeem/confirm` | POST | Confirm and get burn address |
| `/api/transactions/redeem/redemptions` | GET | Get user redemptions |
| `/api/transactions/redeem/redemptions/pending` | GET | Get pending redemptions |
| `/api/transactions/redeem/redemptions/:id/status` | GET | Check redemption status |
| `/api/transactions/redeem/redemptions/:id/verify-transaction` | POST | Verify transaction hash |
| `/api/transactions/redeem/redemptions/:id/cancel` | POST | Cancel redemption |

### Admin Backend

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/staff/redemptions/initiated` | GET | Get initiated redemptions |
| `/api/staff/redemptions/pending` | GET | Get pending (SGHS_RECEIVED) |
| `/api/staff/redemptions/amount-mismatch` | GET | Get amount mismatch redemptions |
| `/api/staff/redemptions/approved` | GET | Get approved redemptions |
| `/api/staff/redemptions/burning` | GET | Get burning redemptions |
| `/api/staff/redemptions/burned` | GET | Get burned redemptions |
| `/api/staff/redemptions/payout-initiated` | GET | Get payout initiated |
| `/api/staff/redemptions/completed` | GET | Get completed redemptions |
| `/api/staff/redemptions/failed` | GET | Get failed redemptions |
| `/api/staff/redemptions/rejected` | GET | Get rejected redemptions |
| `/api/staff/redemptions/:id/confirm` | POST | Approve and burn tokens |
| `/api/staff/redemptions/:id/complete` | POST | Complete redemption |
| `/api/staff/redemptions/:id/refund` | POST | Refund failed redemption |
| `/api/staff/redemptions/:id/review-amount-mismatch` | POST | Review amount mismatch |

## Security Considerations

### HD Wallet Security
- Master mnemonic stored securely (HD_WALLET_MNEMONIC env var)
- Each redemption gets unique address (m/44'/60'/0'/0/{index})
- Private keys never exposed, derived on-demand for sweeping

### Amount Validation
- Strict 1% tolerance for automatic acceptance
- All mismatches require admin review
- Prevents over/under payment exploits

### Admin Permissions
- CONFIRM_REDEMPTIONS: Required for approval and burn
- COMPLETE_REDEMPTIONS: Required for payout completion
- READ_REDEMPTIONS: Required for viewing all pages

### Audit Trail
- All actions recorded in metadata
- Staff ID tracked for all admin actions
- Timestamps for all status changes
- Transaction hashes linked to blockchain

## Error Handling

### Common Errors

1. **Insufficient Balance**
   - User tries to redeem more than available
   - Checked during initialization

2. **Invalid Amount**
   - Amount mismatch detected
   - Requires admin review

3. **Burn Failed**
   - Blockchain transaction failure
   - Redemption marked as FAILED
   - Admin can retry

4. **Timeout**
   - User didn't send tokens within timeframe
   - Redemption can be archived

## Reconciliation

### Token Supply Tracking
- Mint transactions tracked in TokenTransaction
- Burn transactions tracked in TokenTransaction
- Net supply = Total Mints - Total Burns

### Fiat Reserve Tracking
- Deposits tracked in DepositTransaction
- Redemptions tracked in RedeemTransaction
- Net reserve = Total Deposits - Total Completed Redemptions

### Per-Chain Tracking
- Token balances computed per chain
- Redemptions tracked per chain
- Ensures accurate chain-specific accounting

## Environment Variables

### Client Backend
```
HD_WALLET_MNEMONIC="12 or 24 word seed phrase"
MAIN_VAULT_ADDRESS="0x..."
```

### Admin Backend
```
# Standard configuration
DATABASE_URL="postgresql://..."
REDIS_URL="redis://..."
```

## Monitoring

### Key Metrics
- Average redemption time
- Pending redemptions count
- Amount mismatch rate
- Failed redemption rate
- Average payout time

### Alerts
- Redemptions stuck in BURNING > 1 hour
- Amount mismatches requiring review
- Failed redemptions awaiting action
- Old initiated redemptions (> 7 days)

## Future Enhancements

1. **Automated Burning**: Auto-burn approved redemptions after threshold time
2. **Batch Processing**: Process multiple redemptions in single transaction
3. **Webhook Notifications**: Real-time updates to external systems
4. **Advanced Analytics**: Trend analysis and forecasting
5. **Mobile App Support**: Native mobile redemption flow

## Support and Troubleshooting

### User Issues
1. **Sent wrong amount**: Admin reviews in Amount Review page
2. **Sent to wrong address**: Irreversible, user must contact support
3. **Redemption stuck**: Check status, may need admin intervention

### Admin Issues
1. **Burn transaction failed**: Check gas, retry or refund
2. **Payout failed**: Update status, retry payout
3. **System errors**: Check logs, ensure services running

## Version History

- v1.0.0: Initial redemption flow
- v1.1.0: Added amount validation with tolerance
- v1.2.0: Added HD wallet for unique addresses
- v1.3.0: Added admin review for mismatches
- v1.4.0: Separated status pages for better tracking

## Contact

For technical support or questions about this documentation, contact the development team.
