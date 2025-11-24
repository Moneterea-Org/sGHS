import { z } from "zod";

export const transactionSchema = z.object({
  id: z.string(),
  type: z.enum(["DEPOSIT", "WITHDRAWAL", "TRANSFER"]),
  amount: z.string(),
  currency: z.string(),
  balanceAfter: z.string(),
  reference: z.string(),
  description: z.string(),
  status: z.enum(["PENDING", "COMPLETED", "FAILED", "CANCELLED"]),
  createdAt: z.string().datetime(),
  completedAt: z.string().datetime().nullable(),
});

export const transactionHistoryPaginationSchema = z.object({
  total: z.number(),
  limit: z.number(),
  offset: z.number(),
  hasMore: z.boolean(),
});

export const transactionHistoryResponseSchema = z.object({
  transactions: z.array(transactionSchema),
  pagination: transactionHistoryPaginationSchema,
});

export type Transaction = z.infer<typeof transactionSchema>;
export type TransactionHistoryPagination = z.infer<typeof transactionHistoryPaginationSchema>;
export type TransactionHistoryResponse = z.infer<typeof transactionHistoryResponseSchema>;

