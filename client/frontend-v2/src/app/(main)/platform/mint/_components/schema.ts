// schema.ts
import { z } from "zod";

export const createMintFormSchema = (maxAmount: number) =>
  z.object({
    amount: z
      .string()
      .min(1, "Amount is required")
      .refine(
        (val) => {
          const num = parseFloat(val);
          return !isNaN(num) && num > 0;
        },
        { message: "Amount must be a valid number greater than 0" }
      )
      .refine(
        (val) => {
          const num = parseFloat(val);
          return num <= maxAmount;
        },
        { message: `Amount cannot exceed your available balance of ${maxAmount.toLocaleString()} GHS` }
      ),
    chainId: z.string().min(1, "Please select a blockchain network"),
    walletId: z.string().min(1, "Please select a wallet"),
  });

export type MintFormData = z.infer<ReturnType<typeof createMintFormSchema>>;

