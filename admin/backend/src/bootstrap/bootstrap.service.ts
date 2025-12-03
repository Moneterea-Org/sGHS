import {
  BadRequestException,
  UnauthorizedException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { StaffMapper } from 'src/staff/staff.mapper';
import { systemPermissions } from 'src/@database/seeds/permissions.seed';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';

type PermissionStatus = 'Active' | 'Inactive';
type PermissionType = 'System' | 'Custom';

@Injectable()
export class BootstrapService {
  constructor(
    private prisma: PrismaService,
    private auditLogsService: AuditLogsService,
  ) {}

  /**
   * Creates the initial Super Administrator role with all permissions
   * and assigns it to the first super admin staff member.
   * This should only run once during initial system setup.
   */
  async createSuperAdmin(superPassword: string) {
    // Validate super password
    const isValid = superPassword === process.env.SUPER_PASSWORD;
    if (!isValid) {
      throw new UnauthorizedException('Invalid super password.');
    }

    // Check if system is already initialized
    const staffCount = await this.prisma.staff.count();
    if (staffCount > 0) {
      throw new BadRequestException(
        'System already initialized. Staff members already exist.',
      );
    }

    // Seed permissions OUTSIDE transaction first (faster and no atomicity needed)
    await this.seedPermissions();

    // Use transaction for the critical operations only
    const result = await this.prisma.$transaction(
      async (tx) => {
        // Step 1: Get all permissions
        const permissions = await tx.permission.findMany({
          select: { id: true, value: true },
        });

        // Step 2: Create Super Administrator role
        let superAdminRole = await tx.role.findFirst({
          where: { name: 'Super Administrator', type: 'System' },
          include: { permissions: true },
        });

        if (!superAdminRole) {
          superAdminRole = await tx.role.create({
            data: {
              name: 'Super Administrator',
              description:
                'Full system access with all permissions. This role cannot be deleted.',
              type: 'System',
              status: 'Active',
            },
            include: { permissions: true },
          });

          // Step 3: Assign all permissions to Super Administrator role
          await tx.roleOnPermission.createMany({
            data: permissions.map((permission) => ({
              roleId: superAdminRole!.id,
              permissionId: permission.id,
              assignedAt: new Date(),
            })),
            skipDuplicates: true,
          });

          // Reload role with permissions
          superAdminRole = await tx.role.findUnique({
            where: { id: superAdminRole.id },
            include: { permissions: true },
          });
        }

        // Step 4: Check if a staff member already has the super admin role
        const existingSuperAdminStaff = await tx.staff.findFirst({
          where: {
            roleId: superAdminRole!.id,
            deactivatedAt: null,
          },
        });

        if (existingSuperAdminStaff) {
          throw new BadRequestException(
            'System already initialized with a Super Admin.',
          );
        }

        // Step 5: Create Super Admin staff member
        const email = process.env.SUPER_ADMIN_EMAIL || 'superadmin@sghs.com';
        const password = process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin123';
        const firstName = process.env.SUPER_ADMIN_FIRST_NAME || 'Super';
        const lastName = process.env.SUPER_ADMIN_LAST_NAME || 'Admin';
        const middleName = process.env.SUPER_ADMIN_MIDDLE_NAME || '';
        const phone = process.env.SUPER_ADMIN_PHONE || '+233000000000';

        const hashedPassword = await bcrypt.hash(password, 10);

        // Calculate password expiry (90 days from now)
        const passwordExpiry = new Date();
        passwordExpiry.setDate(passwordExpiry.getDate() + 90);

        const superAdmin = await tx.staff.create({
          data: {
            email,
            password: hashedPassword,
            firstName,
            lastName,
            middleName,
            phone,
            status: 'ACTIVE',
            roleId: superAdminRole!.id,
            roleAssignedAt: new Date(),
            lastPasswordChange: new Date(),
            passwordExpiry: passwordExpiry,
            passwordHistory: [],
            createdBy: 'BOOTSTRAP',
          },
        });

        // Step 6: Fetch the complete staff with role for response
        const staffWithRole = await tx.staff.findUnique({
          where: { id: superAdmin.id },
          include: {
            role: {
              include: {
                permissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        });

        return {
          superAdmin,
          staffWithRole,
          permissionsCount: permissions.length,
        };
      },
      {
        maxWait: 10000, // 10 seconds to acquire transaction
        timeout: 15000, // 15 seconds for transaction to complete
      },
    );

    // Step 7: Create audit log AFTER transaction completes successfully
    await this.auditLogsService.createAuditLog({
      staffId: result.superAdmin.id,
      action: AuditAction.SYSTEM_INITIALIZE,
      description: `Initial system setup completed: Super Administrator role created with ${result.permissionsCount} permissions and assigned to ${result.superAdmin.email}.`,
      resource: AuditResource.SYSTEM,
      resourceId: result.superAdmin.id,
      ipAddress: 'SYSTEM',
      userAgent: 'SYSTEM_BOOTSTRAP',
      status: AuditStatus.SUCCESS,
    });

    if (!result.staffWithRole || result.staffWithRole instanceof Error) {
      throw new BadRequestException(
        'Failed to create Super Admin staff member.',
      );
    }

    return StaffMapper.toResponseDto(result.staffWithRole);
  }

  /**
   * Seed all system permissions (OUTSIDE transaction)
   */
  private async seedPermissions(): Promise<void> {
    // Use createMany with skipDuplicates for bulk insert
    await this.prisma.permission.createMany({
      data: systemPermissions.map((p) => ({
        name: p.name,
        value: p.value,
        resource: p.resource,
        action: p.action,
        description: p.description,
        category: p.category,
        riskLevel: p.riskLevel,
        status: p.status as PermissionStatus,
        type: p.type as PermissionType,
      })),
      skipDuplicates: true, // Skip if unique constraint (value) already exists
    });
  }

  /**
   * Check if the system has been initialized
   */
  async isSystemInitialized(): Promise<boolean> {
    const staffCount = await this.prisma.staff.count();
    const superAdminRole = await this.prisma.role.findFirst({
      where: { name: 'Super Administrator', type: 'System' },
    });

    const existingSuperAdmin = await this.prisma.staff.findFirst({
      where: {
        roleId: superAdminRole?.id || '',
        deactivatedAt: null,
      },
    });

    return staffCount > 0 && !!existingSuperAdmin;
  }

  /**
   * Get initialization status with details
   */
  async getInitializationStatus() {
    const staffCount = await this.prisma.staff.count();
    const rolesCount = await this.prisma.role.count();
    const permissionsCount = await this.prisma.permission.count();

    const superAdminRole = await this.prisma.role.findFirst({
      where: { name: 'Super Administrator', type: 'System' },
      include: { _count: { select: { permissions: true, staff: true } } },
    });

    const isInitialized = await this.isSystemInitialized();

    return {
      initialized: isInitialized,
      stats: {
        staff: staffCount,
        roles: rolesCount,
        permissions: permissionsCount,
        superAdminRole: superAdminRole
          ? {
              id: superAdminRole.id,
              name: superAdminRole.name,
              permissionsCount: superAdminRole._count.permissions,
              staffCount: superAdminRole._count.staff,
            }
          : null,
      },
      message: isInitialized
        ? 'System is initialized and ready'
        : 'System needs initialization - call POST /bootstrap with SUPER_PASSWORD',
    };
  }
}
