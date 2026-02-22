// schema.ts
import { z } from "zod";

/**
 * Parse amount string from the redeem form to a number.
 * Strips commas and spaces so "100,000" and "100 000" parse as 100000 (not 100).
 * Use this everywhere we read cryptoAmount from the form for API or validation.
 */
export function parseCryptoAmountString(val: string): number {
  if (typeof val !== "string" || !val.trim()) return NaN;
  const normalized = val.trim().replace(/,/g, "").replace(/\s/g, "");
  return parseFloat(normalized);
}

export const createRedeemFormSchema = (availableBalance: number) => z.object({
  chainId: z.string().min(1, "Blockchain network is required"),
  cryptoAmount: z
    .string()
    .min(1, "Amount is required")
    .refine((val) => {
      const num = parseCryptoAmountString(val);
      return !isNaN(num) && num > 0;
    }, { message: "Amount must be a valid number greater than 0" })
    .refine((val) => {
      const num = parseCryptoAmountString(val);
      return num <= availableBalance;
    }, {
      message: `Amount cannot exceed available balance of ${availableBalance.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} sGHS`,
    }),
  walletId: z.string().min(1, "Wallet address is required"),
  fiatAccountId: z.string().min(1, "Fiat account is required"),
});

export type RedeemFormData = z.infer<ReturnType<typeof createRedeemFormSchema>>;

