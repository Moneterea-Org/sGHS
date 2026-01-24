import crypto from 'crypto';

// Load from environment variables (use AWS KMS, HashiCorp Vault, etc. in production)
function getEncryptionKey(): Buffer {
  const key = process.env.MFA_ENCRYPTION_KEY;
  if (!key) {
    throw new Error('MFA_ENCRYPTION_KEY environment variable is not set');
  }
  const buffer = Buffer.from(key, 'hex');
  if (buffer.length !== 32) {
    throw new Error('MFA_ENCRYPTION_KEY must be 32 bytes (64 hex chars)');
  }
  return buffer;
}

function getBackupCodePepper(): string {
  const pepper = process.env.BACKUP_CODE_PEPPER;
  if (!pepper || pepper.length < 32) {
    throw new Error('BACKUP_CODE_PEPPER must be at least 32 characters');
  }
  return pepper;
}

// Lazy initialization to ensure env vars are loaded
let ENCRYPTION_KEY: Buffer | null = null;
let BACKUP_CODE_PEPPER: string | null = null;

function getEncryptionKeyLazy(): Buffer {
  if (!ENCRYPTION_KEY) {
    ENCRYPTION_KEY = getEncryptionKey();
  }
  return ENCRYPTION_KEY;
}

function getBackupCodePepperLazy(): string {
  if (!BACKUP_CODE_PEPPER) {
    BACKUP_CODE_PEPPER = getBackupCodePepper();
  }
  return BACKUP_CODE_PEPPER;
}

/**
 * Encrypts TOTP secret using AES-256-GCM
 */
export function encryptTotpSecret(plainSecret: string): {
  encrypted: string;
  iv: string;
  keyVersion: number;
} {
  const iv = crypto.randomBytes(16); // 16 bytes IV for AES-GCM
  const cipher = crypto.createCipheriv(
    'aes-256-gcm',
    getEncryptionKeyLazy(),
    iv,
  );

  let encrypted = cipher.update(plainSecret, 'utf8');
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  const authTag = cipher.getAuthTag();

  // Combine encrypted data with auth tag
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
  const combined = Buffer.from(encryptedBase64, 'base64');
  const iv = Buffer.from(ivBase64, 'base64');

  // Extract auth tag (last 16 bytes)
  const authTag = combined.slice(-16);
  const encrypted = combined.slice(0, -16);

  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getEncryptionKeyLazy(),
    iv,
  );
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
    // Generate 8-character alphanumeric code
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
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto
    .createHmac('sha256', getBackupCodePepperLazy())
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
  const hash = crypto
    .createHmac('sha256', getBackupCodePepperLazy())
    .update(salt + inputCode.toUpperCase())
    .digest('hex');

  // Timing-safe comparison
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
