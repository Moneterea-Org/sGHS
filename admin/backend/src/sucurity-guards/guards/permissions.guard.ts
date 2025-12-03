import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { PrismaService } from 'src/prisma/prisma.service';
import { PERMISSIONS_KEY } from './decorators/permissions.decorator';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';

/**
 * PermissionsGuard - Role-Based Access Control (RBAC) Implementation
 *
 * This guard enforces permission-based access control for protected routes.
 * It validates that authenticated users have the required active permissions
 * to access specific endpoints.
 *
 * Key Features:
 * - Validates user authentication and role assignment
 * - Checks for active permissions only (respects deactivated permissions)
 * - Provides detailed error messages for missing vs inactive permissions
 * - Tracks permission usage statistics
 * - Creates comprehensive audit logs for access attempts
 *
 * Explanation of the permission guard logic:
 * 1. **JwtPayload Interface**: Added `email` property to the `JwtPayload` interface
 *    to reflect the user's email in the authentication token.
 *
 * 2. **Permission Fetching**: In the Prisma query that fetches the staff member's
 *    role and permissions, included the `status` field of each permission to
 *    determine if it is active or inactive.
 *
 * 3. **Filtering Active Permissions**: When extracting user permissions, filtered
 *    the permissions to include only those with a status of 'Active'.
 *
 * 4. **Inactive Permission Check**: `checkInactivePermissions` that checks which
 *    of the required permissions are inactive. This method queries the database
 *    for permissions that match the missing permissions and have a status of 'Inactive'.
 *
 * 5. **Detailed Audit Logging**: Enhanced audit logging to specify whether access
 *    was denied due to missing permissions or due to inactive permissions.
 *
 * 6. **Specific Error Messages**: Error handling to provide specific messages when
 *    access is denied due to inactive permissions, guiding users to contact their
 *    administrator.
 *
 * 7. **Incrementing Usage Count**: Updated the `incrementPermissionUsage` method
 *    to only increment the usage count for permissions that are active, ensuring
 *    that inactive permissions do not affect usage statistics.
 */

/**
 * Defines the user structure provided by JwtAuthGuard's successful authentication.
 * We rely on 'sub' (the staffId) being present.
 */
// interface JwtPayload {
//   sub: string; // The Staff ID
//   email: string; // The Staff email
// }

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Get required permissions from the decorator
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    // If no permissions are specified, access is granted
    if (!requiredPermissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();

    // Get the user from the request (set by JwtAuthGuard)
    // const user = request.user as JwtPayload | undefined;

    // Get the user from the db
    const user = request.user as { sub: string } | undefined;

    if (!user || !user.sub) {
      throw new UnauthorizedException(
        'Authentication token missing or invalid.',
      );
    }

    // Fetch the staff member's role and associated permissions
    // Note: We include the 'status' field to check if permissions are active
    type Permission = {
      permission: {
        value: string | null;
        status: string | null; // Active or Inactive
      };
    };
    type Role = {
      name: string;
      type: string; // Accept any string to match Prisma's RoleType
      permissions: Permission[];
    };
    type Staff = { id: string; role: Role | null };

    const staff: Staff | null = await this.prisma.staff.findUnique({
      where: { id: user.sub },
      select: {
        id: true,
        role: {
          select: {
            name: true,
            type: true,
            permissions: {
              select: {
                permission: {
                  select: {
                    value: true,
                    status: true, // Fetch permission status
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!staff || !staff.role) {
      throw new ForbiddenException(
        'Access denied. User is not assigned an active role.',
      );
    }

    // Check the role is super administration,
    // The super admin bypasses all permission checks
    // So even if the permission is inactive, they can still access
    // That way, even if critical permissions are deactivated by mistake,
    // the super admin can still access and fix the issue
    // This is to ensure there is always a way to regain access
    const isSuperAdmin =
      staff.role.name === 'Super Administrator' && staff.role.type === 'System';

    if (!isSuperAdmin) {
      // Extract and normalize the user's permissions
      // IMPORTANT: Only include ACTIVE permissions
      const userPermissions: string[] = Array.isArray(staff.role.permissions)
        ? staff.role.permissions
            .filter((rp) => rp.permission?.status === 'Active') // Filter for active permissions only
            .map((rp) => rp.permission?.value ?? '')
            .filter((value): value is string => !!value)
        : [];

      // Check if the user has ALL of the required permissions (AND logic)
      const hasAllRequiredPermissions = requiredPermissions.every(
        (requiredPerm) => userPermissions.includes(requiredPerm),
      );

      if (!hasAllRequiredPermissions) {
        const missingPermissions = requiredPermissions.filter(
          (perm) => !userPermissions.includes(perm),
        );

        // Check if any of the missing permissions are inactive (deactivated)
        const inactivePermissions =
          await this.checkInactivePermissions(missingPermissions);

        // Create audit log for failed access attempt
        // This helps track unauthorized access attempts and inactive permission usage
        await this.auditLogsService.createAuditLog({
          staffId: user.sub,
          action: 'ACCESS_DENIED',
          description:
            inactivePermissions.length > 0
              ? `Access denied. Attempted to use inactive permissions: ${inactivePermissions.join(', ')}.`
              : `Access denied. Missing required permissions: ${missingPermissions.join(', ')}.`,
          resource: 'permission',
          resourceId: '',
          ipAddress: request.ip ?? '',
          userAgent: request.headers['user-agent'] ?? '',
          status: 'failed',
        });

        // Provide more specific error message based on the reason for denial
        if (inactivePermissions.length > 0) {
          throw new ForbiddenException(
            `Access denied. The following permissions are temporarily inactive: ${inactivePermissions.join(', ')}. Please contact your administrator.`,
          );
        }

        throw new ForbiddenException(
          `Access denied. Missing required permissions: ${missingPermissions.join(', ')}.`,
        );
      }
    }

    console.log(
      `Access granted to staff ID ${user.sub} for permissions: ${requiredPermissions.join(', ')}`,
    );

    // Increment usage count for the permissions being used
    // Fire and forget - don't block the request
    // This helps track which permissions are actively used in the system
    void this.incrementPermissionUsage(requiredPermissions).catch((error) => {
      // Log error but don't fail the request
      void this.auditLogsService.createAuditLog({
        staffId: user.sub,
        action: 'PERMISSION_USAGE_LOG_FAILED',
        description: `Failed to increment permission usage for: ${requiredPermissions.join(', ')}.`,
        resource: 'permission',
        resourceId: '',
        ipAddress: request.ip ?? '',
        userAgent: request.headers['user-agent'] ?? '',
        status: 'failed',
      });
      console.error('Failed to increment permission usage:', error);
    });

    return true;
  }

  /**
   * Check which of the given permissions are inactive
   *
   * This method helps distinguish between:
   * - Permissions the user never had (missing)
   * - Permissions the user had but were deactivated (inactive)
   *
   * @param permissionValues Array of permission values to check
   * @returns Array of inactive permission values
   */
  private async checkInactivePermissions(
    permissionValues: string[],
  ): Promise<string[]> {
    const permissions = await this.prisma.permission.findMany({
      where: {
        value: {
          in: permissionValues,
        },
        status: 'Inactive',
      },
      select: {
        value: true,
      },
    });

    return permissions.map((p) => p.value);
  }

  /**
   * Increments the usage count for the given permissions
   *
   * Only increments for ACTIVE permissions to ensure accurate usage statistics.
   * This data can be used for:
   * - Understanding which permissions are actually being used
   * - Identifying unused permissions that can be removed
   * - Auditing permission usage patterns
   * - Compliance reporting
   *
   * @param permissionValues Array of permission values to increment
   */
  private async incrementPermissionUsage(
    permissionValues: string[],
  ): Promise<void> {
    await this.prisma.permission.updateMany({
      where: {
        value: {
          in: permissionValues,
        },
        status: 'Active', // Only increment for active permissions
      },
      data: {
        usageCount: {
          increment: 1,
        },
        lastUsed: new Date(), // Update last used timestamp
      },
    });
  }
}
