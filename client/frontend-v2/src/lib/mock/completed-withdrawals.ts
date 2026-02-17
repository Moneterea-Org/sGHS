/**
 * Mock data for completed withdrawals (redemptions finished).
 * Backend: GET /transactions/redeem/redemptions?status=COMPLETED or GET /withdrawals/completed.
 */
import type { CompletedWithdrawal } from "@/lib/api/withdrawals";

export const MOCK_COMPLETED_WITHDRAWALS: CompletedWithdrawal[] = [
  {
    id: "wd-completed-001",
    cryptoAmount: "320.00",
    fiatAmount: 320,
    status: "COMPLETED",
    payoutReference: "PAY-2025-01-27-089",
    description: "Withdrawal to MTN Mobile Money",
    fiatAccount: {
      accountName: "Kwame Asante",
      provider: "MTN",
      type: "MOMO",
    },
    createdAt: "2025-01-27T11:00:00.000Z",
    receivedAt: "2025-01-27T11:05:00.000Z",
    burnedAt: "2025-01-27T11:08:00.000Z",
    completedAt: "2025-01-27T11:12:00.000Z",
  },
  {
    id: "wd-completed-002",
    cryptoAmount: 800,
    fiatAmount: 800,
    status: "COMPLETED",
    payoutReference: "PAY-2025-01-26-044",
    description: "Withdrawal to GCB Bank",
    fiatAccount: {
      accountName: "Ama Serwaa",
      provider: "GCB Bank",
      type: "BANK",
    },
    createdAt: "2025-01-26T14:20:00.000Z",
    receivedAt: "2025-01-26T14:25:00.000Z",
    burnedAt: "2025-01-26T14:28:00.000Z",
    completedAt: "2025-01-26T14:35:00.000Z",
  },
  {
    id: "wd-completed-003",
    cryptoAmount: "45.50",
    fiatAmount: 45.5,
    status: "COMPLETED",
    description: "Withdrawal to Vodafone Cash",
    fiatAccount: {
      accountName: "Kofi Mensah",
      provider: "Vodafone",
      type: "MOMO",
    },
    createdAt: "2025-01-25T09:00:00.000Z",
    receivedAt: "2025-01-25T09:04:00.000Z",
    burnedAt: "2025-01-25T09:07:00.000Z",
    completedAt: "2025-01-25T09:10:00.000Z",
  },
  {
    id: "wd-completed-004",
    cryptoAmount: 1500,
    fiatAmount: 1500,
    status: "COMPLETED",
    payoutReference: "PAY-2025-01-24-012",
    description: "Withdrawal to Ecobank",
    fiatAccount: {
      accountName: "Abena Osei",
      provider: "Ecobank",
      type: "BANK",
    },
    createdAt: "2025-01-24T16:00:00.000Z",
    receivedAt: "2025-01-24T16:06:00.000Z",
    burnedAt: "2025-01-24T16:10:00.000Z",
    completedAt: "2025-01-24T16:18:00.000Z",
  },
];
