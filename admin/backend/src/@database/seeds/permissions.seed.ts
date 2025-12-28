import { PrismaClient } from '../../../prisma/generated';

const prisma = new PrismaClient();

/**
 * System Permissions Seed
 *
 * Permission Naming Convention: resource.action[.scope]
 * Examples: permission.read, staff.create, audit_log.read_staff
 *
 * Risk Levels:
 * - Low: Read-only operations
 * - Medium: Create/update operations
 * - High: Delete, assign, security operations
 */

type PermissionStatus = 'Active' | 'Inactive';
type PermissionType = 'System' | 'Custom';

export const systemPermissions = [
  // ============================================================================
  // PERMISSION MANAGEMENT
  // ============================================================================
  {
    name: 'View Permissions', // ☑️
    value: 'permission.read',
    resource: 'permission',
    action: 'read',
    description: 'View all permissions and permission details in the system',
    category: 'Permission Management',
    riskLevel: 'Low',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Deactivate Permission', // ☑️
    value: 'permission.deactivate',
    resource: 'permission',
    action: 'deactivate',
    description:
      'Temporarily deactivate a permission for emergency security responses',
    category: 'Permission Management',
    riskLevel: 'High',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Activate Permission', // ☑️
    value: 'permission.activate',
    resource: 'permission',
    action: 'activate',
    description: 'Reactivate a previously deactivated permission',
    category: 'Permission Management',
    riskLevel: 'High',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },

  // ============================================================================
  // ROLE MANAGEMENT
  // ============================================================================
  {
    name: 'Create Role', // ☑️
    value: 'role.create',
    resource: 'role',
    action: 'create',
    description: 'Create new roles in the system',
    category: 'Role Management',
    riskLevel: 'High',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'View Roles', // ☑️
    value: 'role.read',
    resource: 'role',
    action: 'read',
    description: 'View all roles and role details',
    category: 'Role Management',
    riskLevel: 'Low',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Update Role', // ☑️
    value: 'role.update',
    resource: 'role',
    action: 'update',
    description: 'Update role details and permissions',
    category: 'Role Management',
    riskLevel: 'High',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Delete Role', // ☑️
    value: 'role.delete',
    resource: 'role',
    action: 'delete',
    description: 'Delete roles from the system',
    category: 'Role Management',
    riskLevel: 'High',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Assign Role', // ☑️
    value: 'role.assign',
    resource: 'role',
    action: 'assign',
    description:
      'Assign roles to staff members and perform bulk role assignments',
    category: 'Role Management',
    riskLevel: 'High',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },

  // ============================================================================
  // STAFF MANAGEMENT
  // ============================================================================
  {
    name: 'Create Staff', // ☑️
    value: 'staff.create',
    resource: 'staff',
    action: 'create',
    description:
      'Initiate new staff member registration and create staff accounts',
    category: 'Staff Management',
    riskLevel: 'High',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'View Staff List', // ☑️
    value: 'staff.read',
    resource: 'staff',
    action: 'read',
    description: 'View list of all staff members',
    category: 'Staff Management',
    riskLevel: 'Low',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'View Staff Details', // ☑️
    value: 'staff.read_one',
    resource: 'staff',
    action: 'read',
    description: 'View detailed information of a single staff member',
    category: 'Staff Management',
    riskLevel: 'Low',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Update Staff', // ☑️
    value: 'staff.update',
    resource: 'staff',
    action: 'update',
    description: 'Update staff member information and profiles',
    category: 'Staff Management',
    riskLevel: 'Medium',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Deactivate Staff', // ☑️
    value: 'staff.deactivate',
    resource: 'staff',
    action: 'delete',
    description: 'Deactivate staff member accounts',
    category: 'Staff Management',
    riskLevel: 'High',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Activate Staff', // ☑️
    value: 'staff.activate',
    resource: 'staff',
    action: 'update',
    description: 'Activate staff member accounts',
    category: 'Staff Management',
    riskLevel: 'Medium',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Reset Staff Password', // ☑️
    value: 'staff.password_reset',
    resource: 'staff',
    action: 'password_reset',
    description:
      'Reset password for another staff member (administrative action)',
    category: 'Staff Management',
    riskLevel: 'High',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },

  // ============================================================================
  // AUDIT LOGS
  // ============================================================================
  {
    name: 'View Own Audit Logs', // ☑️
    value: 'audit_log.read',
    resource: 'audit_log',
    action: 'read',
    description: 'View audit logs for the authenticated staff member',
    category: 'Audit & Compliance',
    riskLevel: 'Low',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'View Audit Log Details', // ☑️
    value: 'audit_log.read_detail',
    resource: 'audit_log',
    action: 'read',
    description: 'View detailed information of a specific audit log entry',
    category: 'Audit & Compliance',
    riskLevel: 'Medium',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'View Staff Audit Logs', // ☑️
    value: 'audit_log.read_staff',
    resource: 'audit_log',
    action: 'read',
    description: 'View audit logs for any staff member (administrative access)',
    category: 'Audit & Compliance',
    riskLevel: 'Medium',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Export Audit Logs',
    value: 'audit.export',
    resource: 'audit',
    action: 'export',
    description: 'Export audit logs for compliance and reporting purposes',
    category: 'Audit & Compliance',
    riskLevel: 'Medium',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },

  // ============================================================================
  // ACTIVITY LOGS
  // ============================================================================
  {
    name: 'View Staff Activity Logs', // ☑️
    value: 'activity_log.read_staff',
    resource: 'activity_log',
    action: 'read',
    description: 'View activity logs for a specific staff member',
    category: 'Audit & Compliance',
    riskLevel: 'Low',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },

  // ============================================================================
  // DOCUMENT MANAGEMENT
  // ============================================================================
  {
    name: 'Upload Document', // ☑️
    value: 'document.upload',
    resource: 'document',
    action: 'upload',
    description: 'Upload documents and files to the system',
    category: 'Document Management',
    riskLevel: 'Medium',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },

  // ============================================================================
  // TRANSACTION MANAGEMENT
  // ============================================================================
  // confirm_deposit
  // reject_deposit
  // read_pending_deposits
  // record_transaction
  // update_transaction_status
  // read_account_transaction_history
  // read_user_transaction_history
  // read_transaction_stats
  // reconcile_account
  {
    name: 'Confirm Deposit',
    value: 'confirm_deposit',
    resource: 'transaction',
    action: 'update',
    description: 'Confirm pending deposit transactions',
    category: 'Transaction Management',
    riskLevel: 'High',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Reject Deposit',
    value: 'reject_deposit',
    resource: 'transaction',
    action: 'update',
    description: 'Reject pending deposit transactions',
    category: 'Transaction Management',
    riskLevel: 'High',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'View Pending Deposits',
    value: 'read_pending_deposits',
    resource: 'transaction',
    action: 'read',
    description: 'View list of pending deposit transactions',
    category: 'Transaction Management',
    riskLevel: 'Low',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Record Transaction',
    value: 'record_transaction',
    resource: 'transaction',
    action: 'create',
    description: 'Record new transactions in the system',
    category: 'Transaction Management',
    riskLevel: 'Medium',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Update Transaction Status',
    value: 'update_transaction_status',
    resource: 'transaction',
    action: 'update',
    description: 'Update the status of existing transactions',
    category: 'Transaction Management',
    riskLevel: 'Medium',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },

  {
    name: 'View Account Transaction History',
    value: 'read_account_transaction_history',
    resource: 'transaction',
    action: 'read',
    description: 'View transaction history for specific accounts',
    category: 'Transaction Management',
    riskLevel: 'Low',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'View User Transaction History',
    value: 'read_user_transaction_history',
    resource: 'transaction',
    action: 'read',
    description: 'View transaction history for specific users',
    category: 'Transaction Management',
    riskLevel: 'Low',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },

  {
    name: 'View Transaction Stats',
    value: 'read_transaction_stats',
    resource: 'transaction',
    action: 'read',
    description: 'View statistical summaries of transactions',
    category: 'Transaction Management',
    riskLevel: 'Low',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Reconcile Account',
    value: 'reconcile_account',
    resource: 'transaction',
    action: 'update',
    description: 'Perform account reconciliation processes',
    category: 'Transaction Management',
    riskLevel: 'High',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },

  // ============================================================================
  // PAYMENT ACCOUNT MANAGEMENT
  // ============================================================================
  {
    name: 'View Payment Accounts',
    value: 'payment_account.read',
    resource: 'payment_account',
    action: 'read',
    description: 'View payment accounts in the system',
    category: 'Payment Account Management',
    riskLevel: 'Low',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Create Payment Account',
    value: 'payment_account.create',
    resource: 'payment_account',
    action: 'create',
    description: 'Create new payment accounts in the system',
    category: 'Payment Account Management',
    riskLevel: 'Medium',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Update Payment Account',
    value: 'payment_account.update',
    resource: 'payment_account',
    action: 'update',
    description: 'Update existing payment accounts in the system',
    category: 'Payment Account Management',
    riskLevel: 'Medium',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
  {
    name: 'Delete Payment Account',
    value: 'payment_account.delete',
    resource: 'payment_account',
    action: 'delete',
    description: 'Delete payment accounts from the system',
    category: 'Payment Account Management',
    riskLevel: 'High',
    status: 'Active' as PermissionStatus,
    type: 'System',
  },
];

/**
 * Seed permissions into the database
 */
export async function seedPermissions() {
  console.log('🌱 Seeding system permissions...\n');

  for (const permission of systemPermissions) {
    const existing = await prisma.permission.findUnique({
      where: { value: permission.value },
    });

    if (existing) {
      // Update existing permission metadata
      await prisma.permission.update({
        where: { id: existing.id },
        data: {
          name: permission.name,
          description: permission.description,
          category: permission.category,
          riskLevel: permission.riskLevel,
          status: permission.status,
          resource: permission.resource,
          action: permission.action,
          type: permission.type as PermissionType,
        },
      });
      console.log(`   ✓ Updated: ${permission.value}`);
    } else {
      // Create new permission
      await prisma.permission.create({
        data: {
          name: permission.name,
          value: permission.value,
          description: permission.description,
          category: permission.category,
          riskLevel: permission.riskLevel,
          status: permission.status,
          resource: permission.resource,
          action: permission.action,
          type: permission.type as PermissionType,
        },
      });
      console.log(`   ✓ Created: ${permission.value}`);
    }
  }
}

/**
 * Auto-update Super Administrator role with all permissions
 */
export async function updateSuperAdminPermissions() {
  console.log('🔐 Updating Super Administrator permissions...\n');

  const superAdminRole = await prisma.role.findFirst({
    where: {
      name: 'Super Administrator',
      type: 'System',
    },
  });

  if (!superAdminRole) {
    console.log(
      '   ⚠️  Super Administrator role not found (will be created later)\n',
    );
    return;
  }

  // Get all active permissions
  const allActivePermissions = await prisma.permission.findMany({
    where: { status: 'Active' },
    select: { id: true },
  });

  console.log(`   Found ${allActivePermissions.length} active permissions`);

  // Remove existing permissions
  await prisma.roleOnPermission.deleteMany({
    where: { roleId: superAdminRole.id },
  });

  // Assign all active permissions
  await prisma.roleOnPermission.createMany({
    data: allActivePermissions.map((p) => ({
      roleId: superAdminRole.id,
      permissionId: p.id,
      assignedAt: new Date(),
    })),
  });

  console.log(
    `   ✓ Assigned all ${allActivePermissions.length} permissions to Super Administrator\n`,
  );
}

/**
 * Main execution
 */
async function main() {
  try {
    await seedPermissions();
    await updateSuperAdminPermissions();
  } catch (error) {
    console.error('❌ Error seeding permissions:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run if executed directly
if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
