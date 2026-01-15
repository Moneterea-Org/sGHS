// schema.ts
import { z } from "zod";

export const createRedeemFormSchema = (availableBalance: number) => z.object({
  chainId: z.string().min(1, "Blockchain network is required"),
  cryptoAmount: z
    .string()
    .min(1, "Amount is required")
    .refine((val) => {
      const num = parseFloat(val);
      return !isNaN(num) && num > 0;
    }, { message: "Amount must be a valid number greater than 0" })
    .refine((val) => {
      const num = parseFloat(val);
      return num <= availableBalance;
    }, { 
      message: `Amount cannot exceed available balance of ${availableBalance.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} sGHS` 
    }),
  walletId: z.string().min(1, "Wallet address is required"),
  fiatAccountId: z.string().min(1, "Fiat account is required"),
});

export type RedeemFormData = z.infer<ReturnType<typeof createRedeemFormSchema>>;

