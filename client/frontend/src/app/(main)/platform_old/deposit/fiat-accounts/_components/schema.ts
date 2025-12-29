import { z } from "zod";

export const FiatAccountTypeSchema = z.enum(["BANK", "MOMO"]);

export const CurrencySchema = z.enum(["GHS", "USD"]);

export const LabelSchema = z.enum(["Business", "Standard"]);

// Base schema without conditional validation
const baseCreateFiatAccountSchema = z.object({
  type: FiatAccountTypeSchema,
  provider: z.string().min(1, "Provider is required"),
  accountName: z.string().min(1, "Account name is required"),
  accountNumber: z.string().min(1, "Account number is required"),
  currency: CurrencySchema,
  label: LabelSchema,
  description: z.string().optional(),
});

// Create schema with conditional validation for phone numbers
export const CreateFiatAccountSchema = baseCreateFiatAccountSchema.refine(
  (data) => {
    if (data.type === "MOMO") {
      // Clean account number (remove spaces/dashes)
      const accountNumber = data.accountNumber.replace(/\s|-/g, "");
      // Validate Ghana mobile number: 10 digits starting with 0, or with +233 prefix
      const isValid =
        /^0\d{9}$/.test(accountNumber) || /^\+?233\d{9}$/.test(accountNumber);
      return isValid;
    }
    return true;
  },
  {
    message:
      "Invalid mobile money number. Must be 10 digits starting with 0 (e.g., 0241234567) or include country code (+233)",
    path: ["accountNumber"],
  }
);

export type CreateFiatAccountFormData = z.infer<typeof CreateFiatAccountSchema>;

// Mobile Money providers in Ghana (display names)
export const MOBILE_MONEY_PROVIDERS = [
  "MTN Mobile Money",
  "Vodafone Cash",
  "Telecel Cash",
  "AirtelTigo Money",
] as const;

// Map display names to backend provider codes
export const MOBILE_MONEY_PROVIDER_MAP: Record<string, string> = {
  "MTN Mobile Money": "MTN",
  "Vodafone Cash": "Vodafone",
  "Telecel Cash": "Telecel",
  "AirtelTigo Money": "AirtelTigo",
};

// Bank providers in Ghana
export const BANK_PROVIDERS = [
  "Access Bank",
  "Agricultural Development Bank (ADB)",
  "Bank of Africa",
  "Bank of Ghana",
  "CalBank",
  "Consolidated Bank Ghana",
  "Ecobank Ghana",
  "Fidelity Bank",
  "First National Bank",
  "GCB Bank",
  "Guaranty Trust Bank (GTB)",
  "National Investment Bank (NIB)",
  "Republic Bank",
  "Société Générale",
  "Standard Chartered Bank",
  "Stanbic Bank",
  "United Bank for Africa (UBA)",
  "Universal Merchant Bank (UMB)",
  "Zenith Bank",
] as const;

