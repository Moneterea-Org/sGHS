import * as crypto from 'crypto';

// Lazy getters for environment variables
function getEncryptionKey(): Buffer {
  const key = process.env.MFA_ENCRYPTION_KEY;

  if (!key) {
    throw new Error(
      'MFA_ENCRYPTION_KEY is not defined in environment variables',
    );
  }

  const keyBuffer = Buffer.from(key, 'hex');

  if (keyBuffer.length !== 32) {
    throw new Error('MFA_ENCRYPTION_KEY must be 32 bytes (64 hex chars)');
  }

  return keyBuffer;
}

function getBackupCodePepper(): string {
  const pepper = process.env.BACKUP_CODE_PEPPER;

  if (!pepper) {
    throw new Error(
      'BACKUP_CODE_PEPPER is not defined in environment variables',
    );
  }

  if (pepper.length < 32) {
    throw new Error('BACKUP_CODE_PEPPER must be at least 32 characters');
  }

  return pepper;
}

/**
 * Encrypts TOTP secret using AES-256-GCM
 */
export function encryptTotpSecret(plainSecret: string): {
  encrypted: string;
  iv: string;
  keyVersion: number;
} {
  const ENCRYPTION_KEY = getEncryptionKey(); // Load here
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);

  let encrypted = cipher.update(plainSecret, 'utf8');
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  const authTag = cipher.getAuthTag();

  const combined = Buffer.concat([encrypted, authTag]);

  return {
    encrypted: combined.toString('base64'),
    iv: iv.toString('base64'),
    keyVersion: 1,
  };
}

/**
 * Decrypts TOTP secret
 */
export function decryptTotpSecret(
  encryptedBase64: string,
  ivBase64: string,
): string {
  const ENCRYPTION_KEY = getEncryptionKey(); // Load here
  const combined = Buffer.from(encryptedBase64, 'base64');
  const iv = Buffer.from(ivBase64, 'base64');

  const authTag = combined.slice(-16);
  const encrypted = combined.slice(0, -16);

  const decipher = crypto.createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted);
  decrypted = Buffer.concat([decrypted, decipher.final()]);

  return decrypted.toString('utf8');
}

/**
 * Generates backup codes
 */
export function generateBackupCodes(count: number = 10): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const code = crypto.randomBytes(4).toString('hex').toUpperCase();
    codes.push(code);
  }
  return codes;
}

/**
 * Hashes a backup code with salt
 */
export function hashBackupCode(code: string): {
  hash: string;
  salt: string;
  usedAt: null;
} {
  const BACKUP_CODE_PEPPER = getBackupCodePepper(); // Load here
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto
    .createHmac('sha256', BACKUP_CODE_PEPPER)
    .update(salt + code.toUpperCase())
    .digest('hex');

  return {
    hash,
    salt,
    usedAt: null,
  };
}

/**
 * Verifies a backup code against stored hash
 */
export function verifyBackupCode(
  inputCode: string,
  storedHash: string,
  salt: string,
): boolean {
  const BACKUP_CODE_PEPPER = getBackupCodePepper(); // Load here
  const hash = crypto
    .createHmac('sha256', BACKUP_CODE_PEPPER)
    .update(salt + inputCode.toUpperCase())
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(hash, 'hex'),
    Buffer.from(storedHash, 'hex'),
  );
}

/**
 * Validates IP address format
 */
export function isValidIP(ip: string): boolean {
  const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/;
  const ipv6Regex = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}(\/\d{1,3})?$/;
  return ipv4Regex.test(ip) || ipv6Regex.test(ip);
}
