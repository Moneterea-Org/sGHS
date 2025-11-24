import { z } from "zod";

export const editClientSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 characters"),
  clientType: z.enum([
    "individual",
    "business",
    "financial_institution",
    "merchant",
    "government",
  ]),
  verificationStatus: z.enum(["pending", "verified", "rejected", "suspended"]),
  kycLevel: z.enum(["basic", "enhanced", "premium"]),
  country: z.string().min(2, "Country is required"),
  city: z.string().min(2, "City is required"),
  address: z.string().min(10, "Address must be at least 10 characters"),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  nationalId: z.string().min(5, "National ID is required"),
  occupation: z.string().min(2, "Occupation is required"),
  employer: z.string().min(2, "Employer is required"),
  annualIncome: z.string().min(1, "Annual income is required"),
  businessDetails: z
    .object({
      businessName: z.string().optional(),
      registrationNumber: z.string().optional(),
      businessType: z.string().optional(),
      industry: z.string().optional(),
    })
    .optional(),
  sghsWallet: z.object({
    walletAddress: z.string().min(10, "Wallet address is required"),
    balance: z.string().min(1, "Balance is required"),
    walletStatus: z.enum(["active", "inactive", "suspended"]),
    twoFactorEnabled: z.boolean(),
    biometricEnabled: z.boolean(),
  }),
  complianceInfo: z.object({
    amlRiskScore: z.number().min(0).max(100),
    riskLevel: z.enum(["low", "medium", "high", "critical"]),
    flaggedTransactions: z.number().min(0),
    sanctionsCheck: z.enum(["passed", "failed", "pending"]),
    pepCheck: z.enum(["passed", "failed", "pending"]),
    adverseMediaCheck: z.enum(["passed", "failed", "pending"]),
  }),
});

export type EditClientFormData = z.infer<typeof editClientSchema>;

export interface ClientEditData {
  clientDetails: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    clientType: string;
    verificationStatus: string;
    kycLevel: string;
    country: string;
    city: string;
    address: string;
    dateOfBirth: string;
    nationalId: string;
    occupation: string;
    employer: string;
    annualIncome: string;
    profileImage: string;
    createdAt: string;
    updatedAt: string;
    lastLogin: string | null;
    createdBy: string;
  };
  sghsWallet: {
    walletAddress: string;
    balance: string;
    lastTransaction: string | null;
    transactionCount: number;
    totalVolume: string;
    averageTransactionSize: string;
    walletStatus: string;
    backupPhrase: string;
    twoFactorEnabled: boolean;
    biometricEnabled: boolean;
  };
  complianceInfo: {
    amlRiskScore: number;
    riskLevel: string;
    lastComplianceCheck: string;
    flaggedTransactions: number;
    sanctionsCheck: string;
    pepCheck: string;
    adverseMediaCheck: string;
  };
}
