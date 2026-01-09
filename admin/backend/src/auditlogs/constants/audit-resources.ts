/**
 * Resource types that can be audited
 */
export enum AuditResource {
  AUTHENTICATION = 'authentication',
  USER = 'user',
  DOCUMENT = 'document',
  SECURITY = 'security',
  SYSTEM = 'system',
  SESSION = 'session',
  SIGNUP_TOKEN = 'signup_token',
  WALLET = 'wallet',
  TRANSACTION = 'transaction',
  FIAT_ACCOUNT = 'fiat_account',

  FIAT_DEPOSIT = 'fiat_deposit',
  FIAT_WITHDRAWAL = 'fiat_withdrawal',
  FIAT_TRANSACTION = 'fiat_transaction',

  PAYMENT_ACCOUNT = 'payment_account',
  PAYMENT_METHOD = 'payment_method',

  STAFF = 'staff',

  PLATFORM_WALLET = 'platform_wallet',
  REDEEM = 'redeem',

  EMAIL_TEMPLATE = 'email_template',

  KYC = 'kyc',
}
