// schema.ts
import { z } from "zod";

export const mobileMoneyDepositSchema = z.object({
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
        return num >= 100000;
      },
      { message: "Minimum deposit amount is GHS 100000.00" }
    ),
  referenceNumber: z.string().min(1, "Reference number is required"),
});

export type MobileMoneyDepositFormData = z.infer<typeof mobileMoneyDepositSchema>;

