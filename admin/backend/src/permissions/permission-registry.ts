/**
 * ============================================================================
 * PERMISSION REGISTRY - SINGLE SOURCE OF TRUTH
 * ============================================================================
 *
 * This file is the SINGLE SOURCE OF TRUTH for all permissions in the system.
 * All permissions used in decorators and seed files MUST be defined here.
 *
 * Benefits:
 * - Zero drift: Impossible to use a permission not defined here
 * - Compile-time safety: TypeScript catches typos and missing permissions
 * - IDE autocomplete: Discover all available permissions easily
 * - Refactoring safety: Rename in one place, updates everywhere
 * - Self-documenting: All permissions visible in one location
 *
 * Usage in controllers:
 * ```typescript
 * import { PERMISSIONS } from 'src/permissions/permission-registry';
 *
 * @Permissions(PERMISSIONS.STAFF_CREATE)
 * async createStaff() { ... }
 * ```
 *
 * Permission Naming Convention: RESOURCE_ACTION[_SCOPE]
 * Examples: STAFF_CREATE, AUDIT_LOG_READ_STAFF, PAYMENT_ACCOUNT_DELETE
 */

// ============================================================================
// PERMISSION CONSTANTS
// ============================================================================

export const PERMISSIONS = {
  // Permission Management
  PERMISSION_READ: 'permission.read',
  PERMISSION_DEACTIVATE: 'permission.deactivate',
  PERMISSION_ACTIVATE: 'permission.activate',

  // Role Management
  ROLE_CREATE: 'role.create',
  ROLE_READ: 'role.read',
  ROLE_UPDATE: 'role.update',
  ROLE_DELETE: 'role.delete',
  ROLE_ASSIGN: 'role.assign',

  // Staff Management
  STAFF_CREATE: 'staff.create',
  STAFF_READ: 'staff.read',
  STAFF_READ_ONE: 'staff.read_one',
  STAFF_UPDATE: 'staff.update',
  STAFF_ACTIVATE: 'staff.activate',
  STAFF_DEACTIVATE: 'staff.deactivate',
  STAFF_PASSWORD_RESET: 'staff.password_reset',

  // Audit Logs
  AUDIT_LOG_READ: 'audit_log.read',
  AUDIT_LOG_READ_DETAIL: 'audit_log.read_detail',
  AUDIT_LOG_READ_STAFF: 'audit_log.read_staff',
  AUDIT_EXPORT: 'audit.export',

  // Activity Logs
  ACTIVITY_LOG_READ_STAFF: 'activity_log.read_staff',

  // Document Management
  DOCUMENT_UPLOAD: 'document.upload',

  // Transaction Management
  CONFIRM_DEPOSIT: 'confirm_deposit',
  REJECT_DEPOSIT: 'reject_deposit',
  READ_PENDING_DEPOSITS: 'read_pending_deposits',
  RECORD_TRANSACTION: 'record_transaction',
  UPDATE_TRANSACTION_STATUS: 'update_transaction_status',
  READ_ACCOUNT_TRANSACTION_HISTORY: 'read_account_transaction_history',
  READ_USER_TRANSACTION_HISTORY: 'read_user_transaction_history',
  READ_TRANSACTION_STATS: 'read_transaction_stats',
  RECONCILE_ACCOUNT: 'reconcile_account',

  // Payment Account Management
  PAYMENT_ACCOUNT_READ: 'payment_account.read',
  PAYMENT_ACCOUNT_CREATE: 'payment_account.create',
  PAYMENT_ACCOUNT_UPDATE: 'payment_account.update',
  PAYMENT_ACCOUNT_DELETE: 'payment_account.delete',
  PAYMENT_ACCOUNT_ADD_BANK: 'payment_account.add_bank',

  // Fiat Transaction Extensions
  READ_USER_LEDGER: 'fiat_transaction.read_user_ledger',
  VERIFY_BALANCE: 'fiat_transaction.verify_balance',
  RECONCILE_BALANCES: 'fiat_transaction.reconcile_balances',

  // Limits Management
  VIEW_TIER_LIMITS: 'limits.view_tier',
  UPDATE_TIER_LIMITS: 'limits.update_tier',
  VIEW_USER_LIMITS: 'limits.view_user',
  UPDATE_USER_LIMITS: 'limits.update_user',

  // Client Management
  CLIENT_READ: 'client.read',
  CLIENT_READ_ONE: 'client.read_one',
  CLIENT_ACTIVATE: 'client.activate',
  CLIENT_DEACTIVATE: 'client.deactivate',

  // Dashboard
  DASHBOARD_READ: 'dashboard.read',

  // KYC Management
  READ_KYC: 'kyc.read',
  APPROVE_KYC: 'kyc.approve',
  REJECT_KYC: 'kyc.reject',
  UPDATE_KYC: 'kyc.update',
  REVIEW_KYC: 'review_kyc', // Legacy - kept for backward compatibility

  // Email Template Management
  EMAIL_TEMPLATE_CREATE: 'email-template.create',
  EMAIL_TEMPLATE_READ: 'email-template.read',
  EMAIL_TEMPLATE_UPDATE: 'email-template.update',
  EMAIL_TEMPLATE_DELETE: 'email-template.delete',
  EMAIL_SETTINGS_READ: 'email-settings.read',
  EMAIL_SETTINGS_UPDATE: 'email-settings.update',

  // Auth Policy Management
  AUTH_POLICY_READ: 'auth-policy.read',
  AUTH_POLICY_UPDATE: 'auth-policy.update',
  AUTH_POLICY_RESET: 'auth-policy.reset',

  // Redemption Management
  READ_REDEMPTIONS: 'read_redeemments',
  CONFIRM_REDEMPTIONS: 'confirm_redeemments',
  COMPLETE_REDEMPTIONS: 'complete_redeemments',
  READ_BURN_WALLETS: 'read_burn_wallets',
  ADD_BURN_WALLETS: 'add_burn_wallets',
  TOGGLE_BURN_WALLETS: 'toggle_burn_wallets',
  MANAGE_FEES: 'manage_fees',
  READ_FEES: 'read_fees',

  // System Cleanup Management
  CLEANUP_MANAGE: 'cleanup.manage',

  // Blockchain Settings Management
  BLOCKCHAIN_SETTINGS_READ: 'blockchain-settings.read',
  BLOCKCHAIN_SETTINGS_UPDATE: 'blockchain-settings.update',
} as const;

// Type-safe permission values
export type PermissionValue = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

// ============================================================================
// PERMISSION METADATA FOR SEEDING
// ============================================================================

export interface PermissionMetadata {
  name: string;
  value: PermissionValue;
  resource: string;
  action: string;
  description: string;
  category: string;
  riskLevel: 'Low' | 'Medium' | 'High';
  status: 'Active' | 'Inactive';
  type: 'System' | 'Custom';
}

/**
 * Permission definitions with complete metadata for database seeding
 *
 * IMPORTANT: Every permission constant above MUST have a corresponding entry here.
 * The validation script will detect any mismatches.
 */
export const PERMISSION_DEFINITIONS: PermissionMetadata[] = [
  // ============================================================================
  // PERMISSION MANAGEMENT
  // ============================================================================
  {
    name: 'View Permissions',
    value: PERMISSIONS.PERMISSION_READ,
    resource: 'permission',
    action: 'read',
    description: 'View all permissions and permission details in the system',
    category: 'Permission Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Deactivate Permission',
    value: PERMISSIONS.PERMISSION_DEACTIVATE,
    resource: 'permission',
    action: 'deactivate',
    description:
      'Temporarily deactivate a permission for emergency security responses',
    category: 'Permission Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Activate Permission',
    value: PERMISSIONS.PERMISSION_ACTIVATE,
    resource: 'permission',
    action: 'activate',
    description: 'Reactivate a previously deactivated permission',
    category: 'Permission Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // ROLE MANAGEMENT
  // ============================================================================
  {
    name: 'Create Role',
    value: PERMISSIONS.ROLE_CREATE,
    resource: 'role',
    action: 'create',
    description: 'Create new roles in the system',
    category: 'Role Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View Roles',
    value: PERMISSIONS.ROLE_READ,
    resource: 'role',
    action: 'read',
    description: 'View all roles and role details',
    category: 'Role Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Update Role',
    value: PERMISSIONS.ROLE_UPDATE,
    resource: 'role',
    action: 'update',
    description: 'Update role details and permissions',
    category: 'Role Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Delete Role',
    value: PERMISSIONS.ROLE_DELETE,
    resource: 'role',
    action: 'delete',
    description: 'Delete roles from the system',
    category: 'Role Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Assign Role',
    value: PERMISSIONS.ROLE_ASSIGN,
    resource: 'role',
    action: 'assign',
    description:
      'Assign roles to staff members and perform bulk role assignments',
    category: 'Role Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // STAFF MANAGEMENT
  // ============================================================================
  {
    name: 'Create Staff',
    value: PERMISSIONS.STAFF_CREATE,
    resource: 'staff',
    action: 'create',
    description:
      'Initiate new staff member registration and create staff accounts',
    category: 'Staff Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View Staff List',
    value: PERMISSIONS.STAFF_READ,
    resource: 'staff',
    action: 'read',
    description: 'View list of all staff members',
    category: 'Staff Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View Staff Details',
    value: PERMISSIONS.STAFF_READ_ONE,
    resource: 'staff',
    action: 'read',
    description: 'View detailed information of a single staff member',
    category: 'Staff Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Update Staff',
    value: PERMISSIONS.STAFF_UPDATE,
    resource: 'staff',
    action: 'update',
    description: 'Update staff member information and profiles',
    category: 'Staff Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Deactivate Staff',
    value: PERMISSIONS.STAFF_DEACTIVATE,
    resource: 'staff',
    action: 'delete',
    description: 'Deactivate staff member accounts',
    category: 'Staff Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Activate Staff',
    value: PERMISSIONS.STAFF_ACTIVATE,
    resource: 'staff',
    action: 'update',
    description: 'Activate staff member accounts',
    category: 'Staff Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Reset Staff Password',
    value: PERMISSIONS.STAFF_PASSWORD_RESET,
    resource: 'staff',
    action: 'password_reset',
    description:
      'Reset password for another staff member (administrative action)',
    category: 'Staff Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // AUDIT LOGS
  // ============================================================================
  {
    name: 'View Own Audit Logs',
    value: PERMISSIONS.AUDIT_LOG_READ,
    resource: 'audit_log',
    action: 'read',
    description: 'View audit logs for the authenticated staff member',
    category: 'Audit & Compliance',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View Audit Log Details',
    value: PERMISSIONS.AUDIT_LOG_READ_DETAIL,
    resource: 'audit_log',
    action: 'read',
    description: 'View detailed information of a specific audit log entry',
    category: 'Audit & Compliance',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View Staff Audit Logs',
    value: PERMISSIONS.AUDIT_LOG_READ_STAFF,
    resource: 'audit_log',
    action: 'read',
    description: 'View audit logs for any staff member (administrative access)',
    category: 'Audit & Compliance',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Export Audit Logs',
    value: PERMISSIONS.AUDIT_EXPORT,
    resource: 'audit',
    action: 'export',
    description: 'Export audit logs for compliance and reporting purposes',
    category: 'Audit & Compliance',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // ACTIVITY LOGS
  // ============================================================================
  {
    name: 'View Staff Activity Logs',
    value: PERMISSIONS.ACTIVITY_LOG_READ_STAFF,
    resource: 'activity_log',
    action: 'read',
    description: 'View activity logs for a specific staff member',
    category: 'Audit & Compliance',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // DOCUMENT MANAGEMENT
  // ============================================================================
  {
    name: 'Upload Document',
    value: PERMISSIONS.DOCUMENT_UPLOAD,
    resource: 'document',
    action: 'upload',
    description: 'Upload documents and files to the system',
    category: 'Document Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // TRANSACTION MANAGEMENT
  // ============================================================================
  {
    name: 'Confirm Deposit',
    value: PERMISSIONS.CONFIRM_DEPOSIT,
    resource: 'transaction',
    action: 'update',
    description: 'Confirm pending deposit transactions',
    category: 'Transaction Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Reject Deposit',
    value: PERMISSIONS.REJECT_DEPOSIT,
    resource: 'transaction',
    action: 'update',
    description: 'Reject pending deposit transactions',
    category: 'Transaction Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View Pending Deposits',
    value: PERMISSIONS.READ_PENDING_DEPOSITS,
    resource: 'transaction',
    action: 'read',
    description: 'View list of pending deposit transactions',
    category: 'Transaction Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Record Transaction',
    value: PERMISSIONS.RECORD_TRANSACTION,
    resource: 'transaction',
    action: 'create',
    description: 'Record new transactions in the system',
    category: 'Transaction Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Update Transaction Status',
    value: PERMISSIONS.UPDATE_TRANSACTION_STATUS,
    resource: 'transaction',
    action: 'update',
    description: 'Update the status of existing transactions',
    category: 'Transaction Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View Account Transaction History',
    value: PERMISSIONS.READ_ACCOUNT_TRANSACTION_HISTORY,
    resource: 'transaction',
    action: 'read',
    description: 'View transaction history for specific accounts',
    category: 'Transaction Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View User Transaction History',
    value: PERMISSIONS.READ_USER_TRANSACTION_HISTORY,
    resource: 'transaction',
    action: 'read',
    description: 'View transaction history for specific users',
    category: 'Transaction Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View Transaction Stats',
    value: PERMISSIONS.READ_TRANSACTION_STATS,
    resource: 'transaction',
    action: 'read',
    description: 'View statistical summaries of transactions',
    category: 'Transaction Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Reconcile Account',
    value: PERMISSIONS.RECONCILE_ACCOUNT,
    resource: 'transaction',
    action: 'update',
    description: 'Perform account reconciliation processes',
    category: 'Transaction Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // PAYMENT ACCOUNT MANAGEMENT
  // ============================================================================
  {
    name: 'View Payment Accounts',
    value: PERMISSIONS.PAYMENT_ACCOUNT_READ,
    resource: 'payment_account',
    action: 'read',
    description: 'View payment accounts in the system',
    category: 'Payment Account Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Create Payment Account',
    value: PERMISSIONS.PAYMENT_ACCOUNT_CREATE,
    resource: 'payment_account',
    action: 'create',
    description: 'Create new payment accounts in the system',
    category: 'Payment Account Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Update Payment Account',
    value: PERMISSIONS.PAYMENT_ACCOUNT_UPDATE,
    resource: 'payment_account',
    action: 'update',
    description: 'Update existing payment accounts in the system',
    category: 'Payment Account Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Delete Payment Account',
    value: PERMISSIONS.PAYMENT_ACCOUNT_DELETE,
    resource: 'payment_account',
    action: 'delete',
    description: 'Delete payment accounts from the system',
    category: 'Payment Account Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Add Supported Bank',
    value: PERMISSIONS.PAYMENT_ACCOUNT_ADD_BANK,
    resource: 'payment_account',
    action: 'add_bank',
    description: 'Add new banks to the list of supported payment methods',
    category: 'Payment Account Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // FIAT TRANSACTION EXTENSIONS
  // ============================================================================
  {
    name: 'View User Ledger',
    value: PERMISSIONS.READ_USER_LEDGER,
    resource: 'fiat_transaction',
    action: 'read_user_ledger',
    description:
      'View complete ledger entries and transaction history for a user',
    category: 'Transaction Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Verify Balance',
    value: PERMISSIONS.VERIFY_BALANCE,
    resource: 'fiat_transaction',
    action: 'verify_balance',
    description: 'Verify user balance integrity and perform reconciliation',
    category: 'Transaction Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Reconcile Balances',
    value: PERMISSIONS.RECONCILE_BALANCES,
    resource: 'fiat_transaction',
    action: 'reconcile_balances',
    description: 'Run reconciliation for all user balances',
    category: 'Transaction Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // LIMITS MANAGEMENT
  // ============================================================================
  {
    name: 'View Tier Limits',
    value: PERMISSIONS.VIEW_TIER_LIMITS,
    resource: 'limits',
    action: 'view_tier',
    description: 'View tier-based limits configuration',
    category: 'Limits Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Update Tier Limits',
    value: PERMISSIONS.UPDATE_TIER_LIMITS,
    resource: 'limits',
    action: 'update_tier',
    description: 'Update tier-based limits configuration',
    category: 'Limits Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View User Limits',
    value: PERMISSIONS.VIEW_USER_LIMITS,
    resource: 'limits',
    action: 'view_user',
    description: "View individual user's custom limits",
    category: 'Limits Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Update User Limits',
    value: PERMISSIONS.UPDATE_USER_LIMITS,
    resource: 'limits',
    action: 'update_user',
    description: 'Set or modify custom limits for individual users',
    category: 'Limits Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // CLIENT MANAGEMENT
  // ============================================================================
  {
    name: 'View Clients',
    value: PERMISSIONS.CLIENT_READ,
    resource: 'client',
    action: 'read',
    description: 'View list of all client accounts',
    category: 'Client Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View Client Details',
    value: PERMISSIONS.CLIENT_READ_ONE,
    resource: 'client',
    action: 'read',
    description: 'View detailed information of a single client',
    category: 'Client Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Activate Client',
    value: PERMISSIONS.CLIENT_ACTIVATE,
    resource: 'client',
    action: 'activate',
    description: 'Activate client accounts',
    category: 'Client Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Deactivate Client',
    value: PERMISSIONS.CLIENT_DEACTIVATE,
    resource: 'client',
    action: 'deactivate',
    description: 'Deactivate client accounts',
    category: 'Client Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // KYC MANAGEMENT
  // ============================================================================
  {
    name: 'Read KYC',
    value: PERMISSIONS.READ_KYC,
    resource: 'kyc',
    action: 'read',
    description: 'View KYC submissions and details (individual and business)',
    category: 'KYC Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Approve KYC',
    value: PERMISSIONS.APPROVE_KYC,
    resource: 'kyc',
    action: 'approve',
    description: 'Approve KYC submissions and assign tier levels to users',
    category: 'KYC Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Reject KYC',
    value: PERMISSIONS.REJECT_KYC,
    resource: 'kyc',
    action: 'reject',
    description: 'Reject KYC submissions with reason',
    category: 'KYC Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Update KYC',
    value: PERMISSIONS.UPDATE_KYC,
    resource: 'kyc',
    action: 'update',
    description: 'Update KYC verification steps and progress',
    category: 'KYC Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Review KYC',
    value: PERMISSIONS.REVIEW_KYC,
    resource: 'kyc',
    action: 'review',
    description:
      'Legacy permission - Review and process KYC submissions (view, approve, reject, review steps)',
    category: 'KYC Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // EMAIL TEMPLATE MANAGEMENT
  // ============================================================================
  {
    name: 'Create Email Template',
    value: PERMISSIONS.EMAIL_TEMPLATE_CREATE,
    resource: 'email-template',
    action: 'create',
    description: 'Create new email templates',
    category: 'Email Template Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View Email Templates',
    value: PERMISSIONS.EMAIL_TEMPLATE_READ,
    resource: 'email-template',
    action: 'read',
    description: 'View email templates and their details',
    category: 'Email Template Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Update Email Template',
    value: PERMISSIONS.EMAIL_TEMPLATE_UPDATE,
    resource: 'email-template',
    action: 'update',
    description: 'Update existing email templates',
    category: 'Email Template Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Delete Email Template',
    value: PERMISSIONS.EMAIL_TEMPLATE_DELETE,
    resource: 'email-template',
    action: 'delete',
    description: 'Delete email templates',
    category: 'Email Template Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View Email Settings',
    value: PERMISSIONS.EMAIL_SETTINGS_READ,
    resource: 'email-settings',
    action: 'read',
    description: 'View email provider settings, branding, and preferences',
    category: 'Email Settings Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Update Email Settings',
    value: PERMISSIONS.EMAIL_SETTINGS_UPDATE,
    resource: 'email-settings',
    action: 'update',
    description:
      'Update email provider configurations, branding, and preferences',
    category: 'Email Settings Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // AUTH POLICY MANAGEMENT
  // ============================================================================
  {
    name: 'View Auth Policies',
    value: PERMISSIONS.AUTH_POLICY_READ,
    resource: 'auth-policy',
    action: 'read',
    description: 'View authentication policies and settings',
    category: 'Auth Policy Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Update Auth Policy',
    value: PERMISSIONS.AUTH_POLICY_UPDATE,
    resource: 'auth-policy',
    action: 'update',
    description: 'Update authentication policies and settings',
    category: 'Auth Policy Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Reset Auth Policy',
    value: PERMISSIONS.AUTH_POLICY_RESET,
    resource: 'auth-policy',
    action: 'reset',
    description: 'Reset authentication policies to default settings',
    category: 'Auth Policy Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // REDEMPTION MANAGEMENT
  // ============================================================================
  {
    name: 'View Redemptions',
    value: PERMISSIONS.READ_REDEMPTIONS,
    resource: 'redemption',
    action: 'read',
    description: 'View redemption requests and details',
    category: 'Redemption Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Confirm Redemptions',
    value: PERMISSIONS.CONFIRM_REDEMPTIONS,
    resource: 'redemption',
    action: 'confirm',
    description: 'Confirm redemption and burn sGHS tokens',
    category: 'Redemption Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Complete Redemptions',
    value: PERMISSIONS.COMPLETE_REDEMPTIONS,
    resource: 'redemption',
    action: 'complete',
    description: 'Mark redemption as completed after payout',
    category: 'Redemption Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View Burn Wallets',
    value: PERMISSIONS.READ_BURN_WALLETS,
    resource: 'burn_wallet',
    action: 'read',
    description: 'View burn wallet addresses and balances',
    category: 'Redemption Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Add Burn Wallets',
    value: PERMISSIONS.ADD_BURN_WALLETS,
    resource: 'burn_wallet',
    action: 'create',
    description: 'Add new burn wallet addresses for redemptions',
    category: 'Redemption Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Toggle Burn Wallet Status',
    value: PERMISSIONS.TOGGLE_BURN_WALLETS,
    resource: 'burn_wallet',
    action: 'update',
    description: 'Activate or deactivate burn wallet addresses',
    category: 'Redemption Management',
    riskLevel: 'Medium',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Manage Fees',
    value: PERMISSIONS.MANAGE_FEES,
    resource: 'fees',
    action: 'manage',
    description: 'Create and manage fee structures for redemptions',
    category: 'Redemption Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'View Fees',
    value: PERMISSIONS.READ_FEES,
    resource: 'fees',
    action: 'read',
    description: 'View fee structures and rates',
    category: 'Redemption Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // SYSTEM CLEANUP MANAGEMENT
  // ============================================================================
  {
    name: 'Manage System Cleanup',
    value: PERMISSIONS.CLEANUP_MANAGE,
    resource: 'cleanup',
    action: 'manage',
    description:
      'Manage system cleanup operations (audit logs, login attempts, tokens)',
    category: 'System Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },

  // ============================================================================
  // BLOCKCHAIN SETTINGS MANAGEMENT
  // ============================================================================
  {
    name: 'View Blockchain Settings',
    value: PERMISSIONS.BLOCKCHAIN_SETTINGS_READ,
    resource: 'blockchain-settings',
    action: 'read',
    description:
      'View blockchain configurations, chains, tokens, and smart contracts',
    category: 'Blockchain Settings Management',
    riskLevel: 'Low',
    status: 'Active',
    type: 'System',
  },
  {
    name: 'Update Blockchain Settings',
    value: PERMISSIONS.BLOCKCHAIN_SETTINGS_UPDATE,
    resource: 'blockchain-settings',
    action: 'update',
    description:
      'Update blockchain configurations, chains, tokens, and smart contracts',
    category: 'Blockchain Settings Management',
    riskLevel: 'High',
    status: 'Active',
    type: 'System',
  },
];

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Get all permission values as an array
 */
export function getAllPermissionValues(): PermissionValue[] {
  return Object.values(PERMISSIONS);
}

/**
 * Get all permission metadata
 */
export function getAllPermissionMetadata(): PermissionMetadata[] {
  return PERMISSION_DEFINITIONS;
}

/**
 * Check if a permission value exists in the registry
 */
export function isValidPermission(value: string): value is PermissionValue {
  return getAllPermissionValues().includes(value as PermissionValue);
}

/**
 * Get permission metadata by value
 */
export function getPermissionMetadata(
  value: PermissionValue,
): PermissionMetadata | undefined {
  return PERMISSION_DEFINITIONS.find((p) => p.value === value);
}

/**
 * Group permissions by category
 */
export function getPermissionsByCategory(): Record<
  string,
  PermissionMetadata[]
> {
  return PERMISSION_DEFINITIONS.reduce(
    (acc, permission) => {
      if (!acc[permission.category]) {
        acc[permission.category] = [];
      }
      acc[permission.category].push(permission);
      return acc;
    },
    {} as Record<string, PermissionMetadata[]>,
  );
}

/**
 * Group permissions by resource
 */
export function getPermissionsByResource(): Record<
  string,
  PermissionMetadata[]
> {
  return PERMISSION_DEFINITIONS.reduce(
    (acc, permission) => {
      if (!acc[permission.resource]) {
        acc[permission.resource] = [];
      }
      acc[permission.resource].push(permission);
      return acc;
    },
    {} as Record<string, PermissionMetadata[]>,
  );
}

// Uncomment to enable compile-time validation (will show type error if invalid)
// const _validationCheck: ValidateMetadataCompleteness = true;
