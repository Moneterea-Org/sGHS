import { PrismaClient } from '@prisma/client';
import {
  PERMISSION_DEFINITIONS,
  type PermissionMetadata,
} from '../../permissions/permission-registry';

const prisma = new PrismaClient();

/**
 * System Permissions Seed
 *
 * This file imports permissions from the centralized permission registry.
 * DO NOT add permissions here directly - add them to permission-registry.ts instead.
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

/**
 * Export permission definitions from the registry
 * This ensures single source of truth
 */
export const systemPermissions = PERMISSION_DEFINITIONS;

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
