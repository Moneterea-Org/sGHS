/**
 * Mock data for pending withdrawals (redemptions in progress).
 * Backend can replace this by implementing GET /transactions/redeem/redemptions?status=PENDING&...
 * or a dedicated GET /withdrawals/pending returning the same shape.
 */
import type { PendingWithdrawal } from "@/lib/api/withdrawals";

export const MOCK_PENDING_WITHDRAWALS: PendingWithdrawal[] = [
  {
    id: "wd-pending-001",
    cryptoAmount: "150.50",
    fiatAmount: 150.50,
    status: "PAYOUT_INITIATED",
    payoutReference: "PAY-2025-01-28-001",
    description: "Withdrawal to MTN Mobile Money",
    fiatAccount: {
      accountName: "Kwame Asante",
      provider: "MTN",
      type: "MOMO",
    },
    createdAt: "2025-01-28T10:30:00.000Z",
    receivedAt: "2025-01-28T10:32:00.000Z",
    burnedAt: "2025-01-28T10:35:00.000Z",
  },
  {
    id: "wd-pending-002",
    cryptoAmount: 500,
    fiatAmount: 500,
    status: "BURNING",
    payoutReference: undefined,
    description: "Withdrawal to Bank of Ghana account",
    fiatAccount: {
      accountName: "Ama Serwaa",
      provider: "GCB Bank",
      type: "BANK",
    },
    createdAt: "2025-01-28T09:15:00.000Z",
    receivedAt: "2025-01-28T09:18:00.000Z",
  },
  {
    id: "wd-pending-003",
    cryptoAmount: "75.25",
    fiatAmount: 75.25,
    status: "PENDING_APPROVAL",
    description: "Withdrawal to Vodafone Cash",
    fiatAccount: {
      accountName: "Kofi Mensah",
      provider: "Vodafone",
      type: "MOMO",
    },
    createdAt: "2025-01-28T08:00:00.000Z",
  },
  {
    id: "wd-pending-004",
    cryptoAmount: 1200,
    fiatAmount: 1200,
    status: "SGHS_RECEIVED",
    description: "Withdrawal to Ecobank",
    fiatAccount: {
      accountName: "Abena Osei",
      provider: "Ecobank",
      type: "BANK",
    },
    createdAt: "2025-01-27T16:45:00.000Z",
    receivedAt: "2025-01-27T16:48:00.000Z",
  },
  {
    id: "wd-pending-005",
    cryptoAmount: "250.00",
    fiatAmount: 250,
    status: "AWAITING_SGHS",
    description: "Withdrawal to MTN MoMo",
    fiatAccount: {
      accountName: "Yaw Boateng",
      provider: "MTN",
      type: "MOMO",
    },
    createdAt: "2025-01-27T14:20:00.000Z",
  },
];
