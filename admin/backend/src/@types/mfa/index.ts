import { Prisma } from '../../../prisma/generated';

// Make BackupCodeRecord compatible with Prisma JsonObject
export interface BackupCodeRecord {
  hash: string;
  salt: string;
  usedAt: string | null;
  [key: string]: Prisma.JsonValue; // Add index signature for JsonObject compatibility
}

export interface EncryptedTOTPData {
  encrypted: string;
  iv: string;
  keyVersion: number;
}

export interface MFASetupResult {
  secret: string;
  qrCode: string;
  backupCodes: string[];
}

export interface MFAStatus {
  enabled: boolean;
  enforcedAt: Date | null;
  lastVerifiedAt: Date | null;
  remainingBackupCodes: number;
}
