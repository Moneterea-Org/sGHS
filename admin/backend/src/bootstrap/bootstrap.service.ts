import {
  BadRequestException,
  UnauthorizedException,
  Injectable,
  InternalServerErrorException,
  ForbiddenException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { PERMISSION_DEFINITIONS } from 'src/permissions/permission-registry';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { AuthService } from 'src/auth/auth.service';
import * as crypto from 'crypto';
import { Prisma, Role } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

type PermissionStatus = 'Active' | 'Inactive';
type PermissionType = 'System' | 'Custom';

@Injectable()
export class BootstrapService {
  // Rate limiting for bootstrap attempts
  private readonly MAX_BOOTSTRAP_ATTEMPTS = 3;
  private readonly BOOTSTRAP_ATTEMPT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
  private bootstrapAttempts = new Map<
    string,
    { attempts: number; firstAttempt: Date }
  >();

  constructor(
    private prisma: PrismaService,
    private auditLogsService: AuditLogsService,
    private authService: AuthService,
  ) {
    // Validate environment variables on service initialization
    this.validateBootstrapEnvVars();
  }

  /**
   * Initialize the system by creating Super Admin role with permissions
   * and the first Super Administrator staff member
   */
  async initiateBootstrap(
    superPassword: string,
    ipAddress?: string,
  ): Promise<{
    message: string;
    superAdminEmail: string;
    role: Role | null;
  }> {
    // Check if system is already initialized (prevent re-initialization)
    const isInitialized = await this.isSystemInitialized();
    if (isInitialized) {
      throw new BadRequestException(
        'System is already initialized. Bootstrap endpoint is disabled.',
      );
    }

    // Rate limiting check
    if (ipAddress) {
      this.checkBootstrapRateLimit(ipAddress);
    }

    // Validate super password using constant-time comparison
    const isValid = this.comparePasswords(
      superPassword,
      process.env.SUPER_PASSWORD || '',
    );
    if (!isValid) {
      // Record failed attempt
      if (ipAddress) {
        this.recordBootstrapAttempt(ipAddress, false);
      }

      // Log failed attempt
      try {
        await this.auditLogsService.createAuditLog({
          staffId: undefined, // null during bootstrap - no staff exists yet
          action: AuditAction.SUSPICIOUS_ACTIVITY,
          description: 'Failed bootstrap attempt with invalid super password',
          resource: AuditResource.SYSTEM,
          resourceId: 'BOOTSTRAP',
          ipAddress: ipAddress || 'UNKNOWN',
          userAgent: 'BOOTSTRAP_ATTEMPT',
          status: AuditStatus.FAILED,
        });
      } catch (error) {
        console.error('Failed to log bootstrap attempt:', error);
        // Don't throw - audit logging failure shouldn't block bootstrap
      }

      throw new UnauthorizedException('Invalid super password.');
    }

    // Record successful attempt (before proceeding)
    if (ipAddress) {
      this.recordBootstrapAttempt(ipAddress, true);
    }

    // Seed permissions OUTSIDE transaction first (faster and no atomicity needed)
    await this.seedPermissions();
    // Skip initializeBlockchainSettings during bootstrap - it requires a staff member to exist
    // It will be created lazily by BlockchainSettingsService when first accessed
    // await this.initializeBlockchainSettings();
    await this.initializeKycTierLimits();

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

        // Step 5: Get email and calculate password expiry from security policy
        const email = (process.env.SUPER_ADMIN_EMAIL || '').toLowerCase();
        if (!email) {
          throw new InternalServerErrorException(
            'SUPER_ADMIN_EMAIL environment variable is required.',
          );
        }

        // Use dynamic password expiry from security policy
        // Default to 90 days if policy not found (bootstrap happens before policies exist)
        const passwordExpiryDays = 90; // Default for bootstrap
        const passwordExpiry = new Date();
        passwordExpiry.setDate(passwordExpiry.getDate() + passwordExpiryDays);

        return {
          email,
          superAdminRole,
          permissionsCount: permissions.length,
          passwordExpiry,
        };
      },
      {
        maxWait: 10000, // 10 seconds to acquire transaction
        timeout: 15000, // 15 seconds for transaction to complete
      },
    );

    if (!result.superAdminRole || result.superAdminRole instanceof Error) {
      throw new BadRequestException(
        'Failed to create Super Admin role during bootstrap.',
      );
    }

    // Create minimal request object for bootstrap (initiateNewStaff needs it for audit logging)
    const mockRequest = {
      ip: 'SYSTEM',
      headers: {
        'user-agent': 'SYSTEM_BOOTSTRAP',
      },
      connection: {
        remoteAddress: 'SYSTEM',
      },
    } as unknown as Request;

    // Initiate creation of Super Admin staff member (sends verification email)
    // This happens outside transaction because it involves email sending
    // If this fails, the role exists but no staff - this is acceptable for bootstrap
    // The admin can retry or use the verification link
    try {
      await this.authService.initiateNewStaff(
        result.email,
        result.superAdminRole.id,
        'SYSTEM',
        mockRequest,
      );
    } catch (error) {
      // Log the error but don't fail bootstrap - role is created, email can be resent
      console.error('Failed to send bootstrap email:', error);
      try {
        await this.auditLogsService.createAuditLog({
          staffId: undefined, // null during bootstrap - no staff exists yet
          action: AuditAction.SYSTEM_INITIALIZE,
          description: `Bootstrap completed but email sending failed: ${error instanceof Error ? error.message : 'Unknown error'}. Role created successfully.`,
          resource: AuditResource.SYSTEM,
          resourceId: 'SYSTEM',
          ipAddress: 'SYSTEM',
          userAgent: 'SYSTEM_BOOTSTRAP',
          status: AuditStatus.FAILED,
        });
      } catch (auditError) {
        console.error(
          'Failed to create audit log for email failure:',
          auditError,
        );
        // Don't throw - audit logging failure shouldn't block bootstrap
      }
    }

    // Step 7: Create audit log AFTER transaction completes successfully
    try {
      await this.auditLogsService.createAuditLog({
        staffId: undefined, // null during bootstrap - no staff exists yet
        action: AuditAction.SYSTEM_INITIALIZE,
        description: `Initial system setup completed: Super Administrator role created with ${result.permissionsCount} permissions and assigned to ${result.email}.`,
        resource: AuditResource.SYSTEM,
        resourceId: 'SYSTEM',
        ipAddress: 'SYSTEM',
        userAgent: 'SYSTEM_BOOTSTRAP',
        status: AuditStatus.SUCCESS,
      });
    } catch (error) {
      console.error('Failed to create bootstrap audit log:', error);
      // Don't throw - audit logging failure shouldn't block successful bootstrap
    }

    return {
      message: 'System initialized successfully.',
      superAdminEmail: result.email,
      role: result.superAdminRole,
    };
  }

  /**
   * Seed security policies for SUPER_ADMIN and NORMAL_STAFF
   * @param createdBy - The staff ID of the creator (usually the super admin)
   */
  private async seedSecurityPolicies(createdBy: string): Promise<void> {
    // Create NORMAL_STAFF security policy if it doesn't exist
    const normalStaffPolicy = await this.prisma.securityPolicy.findUnique({
      where: { type: 'NORMAL_STAFF' },
    });

    if (!normalStaffPolicy) {
      await this.prisma.securityPolicy.create({
        data: {
          type: 'NORMAL_STAFF',
          // Use defaults from schema
          mfaRequired: false,
          requireHardwareKey: false,
          ipWhitelistEnabled: false,
          allowedIPs: [],
          geoRestrictionEnabled: false,
          allowedCountries: [],
          blockVPNs: false,
          maxSessionDuration: 12 * 60 * 60 * 1000, // 12 hours
          idleTimeout: 30 * 60 * 1000, // 30 minutes
          maxConcurrentSessions: 5,
          requireReauthForCritical: true,
          reauthValidityWindow: 5 * 60 * 1000, // 5 minutes
          trustedProxies: [],
          vpnCheckEnabled: false,
          maxFailedLoginAttempts: 5,
          accountLockDurationMinutes: 30,
          autoUnlockAfterLockout: true,
          notifyOnAccountLockout: true,
          minPasswordLength: 8,
          passwordExpiryDays: 90,
          requireUppercase: true,
          requireLowercase: true,
          requireNumber: true,
          requireSpecialChar: true,
          businessHoursOnly: false,
          allowedHoursStart: null,
          allowedHoursEnd: null,
          allowedDays: [1, 2, 3, 4, 5], // Monday-Friday
          timezone: 'Africa/Accra',
          createdBy: createdBy,
        },
      });
    }

    // Create SUPER_ADMIN security policy if it doesn't exist
    const superAdminPolicy = await this.prisma.securityPolicy.findUnique({
      where: { type: 'SUPER_ADMIN' },
    });

    if (!superAdminPolicy) {
      await this.prisma.securityPolicy.create({
        data: {
          type: 'SUPER_ADMIN',
          // Use defaults from schema
          mfaRequired: false,
          requireHardwareKey: false,
          ipWhitelistEnabled: false,
          allowedIPs: [],
          geoRestrictionEnabled: false,
          allowedCountries: [],
          blockVPNs: false,
          maxSessionDuration: 30 * 60 * 1000, // 30 minutes
          idleTimeout: 10 * 60 * 1000, // 10 minutes
          maxConcurrentSessions: 2,
          requireReauthForCritical: true,
          reauthValidityWindow: 5 * 60 * 1000, // 5 minutes
          trustedProxies: [],
          vpnCheckEnabled: false,
          maxFailedLoginAttempts: 3,
          accountLockDurationMinutes: 30,
          autoUnlockAfterLockout: true,
          notifyOnAccountLockout: true,
          minPasswordLength: 8,
          passwordExpiryDays: 90,
          requireUppercase: true,
          requireLowercase: true,
          requireNumber: true,
          requireSpecialChar: true,
          businessHoursOnly: false,
          allowedHoursStart: null,
          allowedHoursEnd: null,
          allowedDays: [],
          timezone: null,
          createdBy: createdBy,
        },
      });
    }
  }

  /**
   * Seed all system permissions (OUTSIDE transaction)
   */
  private async seedPermissions(): Promise<void> {
    await this.prisma.permission.createMany({
      data: PERMISSION_DEFINITIONS.map((p) => ({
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
      skipDuplicates: true,
    });
  }

  private async initializeBlockchainSettings(): Promise<void> {
    const existingSettings = await this.prisma.blockchainSettings.findFirst();
    if (existingSettings) {
      return;
    }

    await this.prisma.blockchainSettings.create({
      data: {
        defaultChain: '8453',
        createdBy: 'system',
      },
    });

    const defaultChains = [
      {
        chainId: '8453',
        chainIdHex: '0x2105',
        name: 'Base',
        shortName: 'base',
        rpcUrl: 'https://mainnet.base.org',
        rpcUrls: ['https://mainnet.base.org', 'https://base.llamarpc.com'],
        nativeCurrencyName: 'Ether',
        nativeCurrencySymbol: 'ETH',
        nativeCurrencyDecimals: 18,
        blockExplorer: 'https://basescan.org',
        blockExplorerApi: 'https://api.basescan.org/api',
        isTestnet: false,
        isActive: true,
        gasPriceMin: '0.01',
        gasPriceMax: '5',
      },
      {
        chainId: '56',
        chainIdHex: '0x38',
        name: 'BNB Smart Chain',
        shortName: 'bsc',
        rpcUrl: 'https://bsc-dataseed.binance.org',
        rpcUrls: [
          'https://bsc-dataseed.binance.org',
          'https://bsc.publicnode.com',
        ],
        nativeCurrencyName: 'BNB',
        nativeCurrencySymbol: 'BNB',
        nativeCurrencyDecimals: 18,
        blockExplorer: 'https://bscscan.com',
        blockExplorerApi: 'https://api.bscscan.com/api',
        isTestnet: false,
        isActive: true,
        gasPriceMin: '3',
        gasPriceMax: '50',
      },
    ];

    await this.prisma.chainConfiguration.createMany({
      data: defaultChains.map((chain) => ({
        ...chain,
        createdBy: 'system',
      })),
      skipDuplicates: true,
    });

    const abiPath = path.join(
      __dirname,
      '..',
      'blockchain-config',
      'StableGhanaCedis.json.json',
    );
    let sghsAbi: Record<string, unknown>[] = [];

    try {
      const abiFileContent = fs.readFileSync(abiPath, 'utf-8');
      const parsedAbi: unknown = JSON.parse(abiFileContent);
      sghsAbi = ((parsedAbi as Record<string, unknown>).abi ||
        parsedAbi) as Record<string, unknown>[];
    } catch {
      console.warn('Could not load sGHS ABI file, using empty ABI array');
    }

    const defaultSmartContracts = [
      {
        chainId: '8453',
        chainName: 'Base',
        contractAddress: '0x0000000000000000000000000000000000000000',
        abi: sghsAbi as Prisma.InputJsonValue,
        isTestnet: false,
        isActive: false,
        createdBy: 'system',
      },
    ];

    await this.prisma.smartContract.createMany({
      data: defaultSmartContracts,
      skipDuplicates: true,
    });
  }

  /**
   * Initialize KYC tier limits
   * This ensures that at least TIER_1 exists for new user signups
   */
  private async initializeKycTierLimits(): Promise<void> {
    // Check if TIER_1 already exists
    const existingTier1 = await this.prisma.kycTierLimit.findFirst({
      where: { tier: 'TIER_1' },
    });

    if (existingTier1) {
      return; // Already initialized
    }

    // Create TIER_1 with default minimal limits
    // These can be updated later by admins through the tier management interface
    await this.prisma.kycTierLimit.create({
      data: {
        tier: 'TIER_1',
        singleMint: 0,
        dailyMint: 0,
        monthlyMint: 0,
        singleRedemption: 0,
        dailyRedemption: 0,
        monthlyRedemption: 0,
        minimumDeposit: 0,
        isActive: true,
      },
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
    try {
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
          : 'System needs initialization - call POST /bootstrap/start-system with SUPER_PASSWORD',
      };
    } catch (error: unknown) {
      // Handle case where tables don't exist yet (migrations not run)
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        (error.code === 'P2021' ||
          (typeof error === 'object' &&
            'message' in error &&
            typeof error.message === 'string' &&
            error.message.includes('does not exist')))
      ) {
        return {
          initialized: false,
          stats: {
            staff: 0,
            roles: 0,
            permissions: 0,
            superAdminRole: null,
          },
          message:
            'Database tables do not exist. Please run database migrations: npx prisma migrate deploy',
        };
      }
      throw error;
    }
  }

  /**
   * Validate bootstrap environment variables
   */
  private validateBootstrapEnvVars(): void {
    if (!process.env.SUPER_PASSWORD) {
      throw new InternalServerErrorException(
        'SUPER_PASSWORD environment variable is required for bootstrap.',
      );
    }
    if (!process.env.SUPER_ADMIN_EMAIL) {
      throw new InternalServerErrorException(
        'SUPER_ADMIN_EMAIL environment variable is required for bootstrap.',
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(process.env.SUPER_ADMIN_EMAIL)) {
      throw new InternalServerErrorException(
        'SUPER_ADMIN_EMAIL must be a valid email address.',
      );
    }

    // Validate password length
    if (process.env.SUPER_PASSWORD.length < 8) {
      throw new InternalServerErrorException(
        'SUPER_PASSWORD must be at least 8 characters long.',
      );
    }
  }

  /**
   * Constant-time password comparison (prevents timing attacks)
   */
  private comparePasswords(input: string, stored: string): boolean {
    if (!stored || !input) return false;
    if (input.length !== stored.length) {
      // Still do comparison to maintain constant time
      crypto.timingSafeEqual(Buffer.from(input), Buffer.from(stored));
      return false;
    }
    return crypto.timingSafeEqual(Buffer.from(input), Buffer.from(stored));
  }

  /**
   * Check bootstrap rate limiting
   */
  private checkBootstrapRateLimit(ipAddress: string): void {
    const attempts = this.bootstrapAttempts.get(ipAddress);
    const now = Date.now();
    const windowStart = now - this.BOOTSTRAP_ATTEMPT_WINDOW_MS;

    if (attempts) {
      // Clean up old attempts
      if (attempts.firstAttempt.getTime() < windowStart) {
        this.bootstrapAttempts.delete(ipAddress);
        return; // Window expired, allow attempt
      }

      // Check if exceeded max attempts
      if (attempts.attempts >= this.MAX_BOOTSTRAP_ATTEMPTS) {
        throw new ForbiddenException(
          'Too many bootstrap attempts. Please try again in 1 hour.',
        );
      }
    }
  }

  /**
   * Record bootstrap attempt
   */
  private recordBootstrapAttempt(ipAddress: string, success: boolean): void {
    if (success) {
      // Clear attempts on success
      this.bootstrapAttempts.delete(ipAddress);
      return;
    }

    // Record failed attempt
    const existing = this.bootstrapAttempts.get(ipAddress);
    if (existing) {
      existing.attempts += 1;
    } else {
      this.bootstrapAttempts.set(ipAddress, {
        attempts: 1,
        firstAttempt: new Date(),
      });
    }
  }
}
