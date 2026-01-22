// lib/middleware/types.ts
export type KycStatus =
  | "NOT_SUBMITTED"
  | "PENDING"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "FAILED";

export type AccountType = "STANDARD" | "BUSINESS";

export interface UserSession {
  id: string;
  email: string;
  fullName?: string | null;
  emailVerified: boolean;
  kycStatus: KycStatus;
  accountType: AccountType;
  mfaEnabled: boolean;
}

export interface SessionCookie {
  userId: string;
  expiresAt: number;
}
