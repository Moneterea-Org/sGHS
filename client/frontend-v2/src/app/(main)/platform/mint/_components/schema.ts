// schema.ts
import { z } from "zod";

export const depositChannelSchema = z.enum(["BANK", "MOMO"]);

export type DepositChannel = z.infer<typeof depositChannelSchema>;

/** Deposit step: min amount for bank (100,000), mobile money (10). */
// export const depositStepSchema = (channel: DepositChannel) =>
//   z.object({
//     depositAmount: z
//       .string()
//       .min(1, "Amount is required")
//       .refine(
//         (val) => {
//           const num = parseFloat(val);
//           return !isNaN(num) && num > 0;
//         },
//         { message: "Amount must be a valid number greater than 0" }
//       )
//       .refine(
//         (val) => {
//           const num = parseFloat(val);
//           const min = channel === "BANK" ? 100_000 : 10;
//           return num >= min;
//         },
//         {
//           message:
//             channel === "BANK"
//               ? "Minimum deposit amount is GHS 100,000.00"
//               : "Minimum deposit amount is GHS 10.00",
//         }
//       ),
//     depositReference: z.string().min(1, "Reference number is required"),
//   });

// export type DepositStepData = z.infer<ReturnType<typeof depositStepSchema>>;

export const createMintFormSchema = (minAmount: number, maxAmount: number) =>
  z.object({
    // Step 1: deposit (optional fields; validated separately when initiating deposit)
    depositChannel: depositChannelSchema,
    // depositAmount: z.string().optional(),
    depositReference: z.string(),
    // Step 2–4: mint
    depositAmount: z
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
          if (maxAmount <= 0) return false; // no capacity today
          return num >= minAmount && num <= maxAmount;
        },
        {
          message:
            maxAmount <= 0
              ? "Daily mint limit reached. Try again after the daily reset."
              : `Amount must be between ${minAmount.toLocaleString()} GHS and ${maxAmount.toLocaleString()} GHS`,
        }
      ),
    chainId: z.string().min(1, "Please select a blockchain network"),
    walletId: z.string().min(1, "Please select a wallet"),
  });

export type MintFormData = z.infer<ReturnType<typeof createMintFormSchema>>;

