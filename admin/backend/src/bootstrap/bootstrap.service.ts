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
    // Platform defaults (createdBy optional for bootstrap - no staff yet)
    await this.initializeBlockchainSettings();
    await this.initializeBurnWallets();
    await this.initializeCleanupSettings();
    await this.seedSecurityPolicies(null);
    await this.initializeKycTierLimits();
    await this.initializeSupportedBanks();
    await this.initializePaymentAccounts();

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
   * @param createdBy - The staff ID of the creator, or null for bootstrap (system)
   */
  private async seedSecurityPolicies(createdBy: string | null): Promise<void> {
    // Create NORMAL_STAFF security policy if it doesn't exist
    const normalStaffPolicy = await this.prisma.securityPolicy.findUnique({
      where: { type: 'NORMAL_STAFF' },
    });

    if (!normalStaffPolicy) {
      await this.prisma.securityPolicy.create({
        data: {
          type: 'NORMAL_STAFF',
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
          createdBy,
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
          createdBy,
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

  /** Resolve bootstrap data directory (bootstrap/data, copied to dist by Nest assets). */
  private getBootstrapDataDir(): string {
    return path.join(__dirname, 'data');
  }

  /** Load and parse a JSON file from bootstrap data dir. Returns null if missing or invalid. */
  private loadBootstrapJson<T>(filename: string): T | null {
    const filePath = path.join(this.getBootstrapDataDir(), filename);
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(content) as T;
    } catch {
      return null;
    }
  }

  private getDefaultChainId(): string {
    return (process.env.BOOTSTRAP_DEFAULT_CHAIN ?? '8453').trim();
  }

  private static readonly CHAIN_STR = (v: unknown) =>
    typeof v === 'string' || typeof v === 'number' ? String(v) : '';

  /** Normalize raw chain objects (from env or file) to typed chain config. Supports any number of chains. */
  private normalizeChains(parsed: Array<Record<string, unknown>>): Array<{
    chainId: string;
    chainIdHex: string;
    name: string;
    shortName: string;
    rpcUrl: string;
    rpcUrls: string[];
    nativeCurrencyName: string;
    nativeCurrencySymbol: string;
    nativeCurrencyDecimals: number;
    blockExplorer: string;
    blockExplorerApi: string;
    isTestnet: boolean;
    isActive: boolean;
    gasPriceMin: string;
    gasPriceMax: string;
  }> {
    const str = BootstrapService.CHAIN_STR;
    return parsed.map((c) => ({
      chainId: str(c.chainId),
      chainIdHex: str(c.chainIdHex),
      name: str(c.name),
      shortName: str(c.shortName),
      rpcUrl: str(c.rpcUrl),
      rpcUrls: Array.isArray(c.rpcUrls) ? c.rpcUrls.map((u) => str(u)) : [],
      nativeCurrencyName: str(c.nativeCurrencyName),
      nativeCurrencySymbol: str(c.nativeCurrencySymbol),
      nativeCurrencyDecimals: Number(c.nativeCurrencyDecimals ?? 18),
      blockExplorer: str(c.blockExplorer),
      blockExplorerApi: str(c.blockExplorerApi),
      isTestnet: Boolean(c.isTestnet),
      isActive: c.isActive !== false,
      gasPriceMin: str(c.gasPriceMin),
      gasPriceMax: str(c.gasPriceMax),
    }));
  }

  /** Single default chain used only when no env and no data/chains.json. Number of chains is otherwise unbounded. */
  private static readonly FALLBACK_CHAIN = {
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
  } as const;

  /**
   * Resolve chain configs from data/chains.json only. Fallback to single default chain if file missing/invalid.
   * File can contain any number of chains.
   */
  private getDefaultChains(): Array<{
    chainId: string;
    chainIdHex: string;
    name: string;
    shortName: string;
    rpcUrl: string;
    rpcUrls: string[];
    nativeCurrencyName: string;
    nativeCurrencySymbol: string;
    nativeCurrencyDecimals: number;
    blockExplorer: string;
    blockExplorerApi: string;
    isTestnet: boolean;
    isActive: boolean;
    gasPriceMin: string;
    gasPriceMax: string;
  }> {
    const fromFile =
      this.loadBootstrapJson<Array<Record<string, unknown>>>('chains.json');
    if (Array.isArray(fromFile) && fromFile.length > 0) {
      return this.normalizeChains(fromFile);
    }
    const fallback = BootstrapService.FALLBACK_CHAIN;
    return [
      {
        ...fallback,
        rpcUrls: [...fallback.rpcUrls],
      },
    ];
  }

  private async initializeBlockchainSettings(): Promise<void> {
    const existingSettings = await this.prisma.blockchainSettings.findFirst();
    if (existingSettings) {
      return;
    }

    const defaultChainId = this.getDefaultChainId();
    await this.prisma.blockchainSettings.create({
      data: {
        defaultChain: defaultChainId,
        createdBy: null, // bootstrap (system)
      },
    });

    const defaultChains = this.getDefaultChains();
    await this.prisma.chainConfiguration.createMany({
      data: defaultChains.map((chain) => ({
        ...chain,
        createdBy: null, // bootstrap (system)
      })),
      skipDuplicates: true,
    });

    let sghsAbi: Record<string, unknown>[] = [];

    const abiData = this.loadBootstrapJson<{ abi?: unknown } | unknown[]>(
      'StableGhanaCedis.json',
    );
    if (abiData && typeof abiData === 'object') {
      if (Array.isArray(abiData)) {
        sghsAbi = abiData as Record<string, unknown>[];
      } else {
        const withAbi = abiData as { abi?: unknown };
        sghsAbi = Array.isArray(withAbi.abi)
          ? (withAbi.abi as Record<string, unknown>[])
          : [];
      }
    }
    if (sghsAbi.length === 0) {
      console.warn(
        'Could not load sGHS ABI from data/StableGhanaCedis.json, using empty ABI array',
      );
    }

    const contractAddress = (
      process.env.SGHS_CONTRACT_ADDRESS ??
      '0x0000000000000000000000000000000000000000'
    ).trim();
    const defaultChainForContract =
      defaultChains.find((c) => c.chainId === defaultChainId) ??
      defaultChains[0];

    const defaultSmartContracts = [
      {
        chainId: defaultChainId,
        chainName: defaultChainForContract.name,
        contractAddress,
        abi: sghsAbi as Prisma.InputJsonValue,
        isTestnet: defaultChainForContract.isTestnet,
        isActive: false,
        createdBy: null, // bootstrap (system)
      },
    ];

    await this.prisma.smartContract.createMany({
      data: defaultSmartContracts,
      skipDuplicates: true,
    });
  }

  /**
   * Create one burn wallet per chain representing the redemption vault.
   * Uses REDEMPTION_VAULT_ADDRESS from env (same address on all chains). Tokens are swept here
   * by the client; admin burns from this address. Set BURN_WALLET_PRIVATE_KEY_{CHAIN_ID} to the
   * vault key for each chain.
   */
  private async initializeBurnWallets(): Promise<void> {
    const rawVault = (
      process.env.REDEMPTION_VAULT_ADDRESS ??
      process.env.MAIN_VAULT_ADDRESS ??
      ''
    ).trim();
    if (!rawVault) {
      return;
    }
    const address = rawVault.toLowerCase();
    const defaultChains = this.getDefaultChains();
    for (const chain of defaultChains) {
      const existing = await this.prisma.burnWallet.findFirst({
        where: { chainId: chain.chainId, address },
      });
      if (existing) continue;
      await this.prisma.burnWallet.create({
        data: {
          chainId: chain.chainId,
          chainName: chain.name,
          address,
          isActive: true,
          purpose: `Vault for ${chain.name} – redemption funds swept here; burns from this address`,
          totalReceived: 0,
          totalBurned: 0,
        },
      });
    }
  }

  /** Default KYC tier limits for TIER_1–TIER_4 (GHS). Tiers 5–10 use zero limits. */
  private static readonly KYC_TIER_DEFAULTS: Partial<
    Record<
      'TIER_1' | 'TIER_2' | 'TIER_3' | 'TIER_4',
      {
        singleMint: number;
        dailyMint: number;
        monthlyMint: number;
        minimumSingleMint: number;
        singleRedemption: number;
        dailyRedemption: number;
        monthlyRedemption: number;
        minimumSingleRedemption: number;
        minimumDeposit: number;
      }
    >
  > = {
    TIER_1: {
      singleMint: 100000, // should be the lowest single mint limit
      dailyMint: 500000, // should be the lowest daily mint limit
      monthlyMint: 2500000, // should be the lowest monthly mint limit
      minimumSingleMint: 100000, // should be the lowest minimum single mint limit
      singleRedemption: 100000, // should be the lowest single redemption limit
      dailyRedemption: 500000, // should be the lowest daily redemption limit
      monthlyRedemption: 2500000, // should be the lowest monthly redemption limit
      minimumSingleRedemption: 100000, // should be the lowest minimum single redemption limit
      minimumDeposit: 100000, // should be the lowest minimum deposit limit
    },
    TIER_2: {
      singleMint: 150000, // should be higher than tier 1
      dailyMint: 750000,
      monthlyMint: 3750000,
      minimumSingleMint: 150000,
      singleRedemption: 150000,
      dailyRedemption: 750000,
      monthlyRedemption: 3750000,
      minimumSingleRedemption: 150000,
      minimumDeposit: 150000,
    },
    TIER_3: {
      singleMint: 200000, // should be higher than tier 2
      dailyMint: 2000000,
      monthlyMint: 10000000,
      minimumSingleMint: 200000,
      singleRedemption: 200000,
      dailyRedemption: 1000000,
      monthlyRedemption: 5000000,
      minimumSingleRedemption: 200000,
      minimumDeposit: 200000,
    },
    TIER_4: {
      singleMint: 300000, // should be higher than tier 3
      dailyMint: 3000000,
      monthlyMint: 15000000,
      minimumSingleMint: 300000,
      singleRedemption: 300000,
      dailyRedemption: 1500000,
      monthlyRedemption: 7500000,
      minimumSingleRedemption: 300000,
      minimumDeposit: 300000,
    },
  };

  /**
   * Initialize KYC tier limits for TIER_1–TIER_10. TIER_1–TIER_4 get default GHS limits; TIER_5–TIER_10 get zero limits.
   */
  private async initializeKycTierLimits(): Promise<void> {
    const tiers: Array<
      | 'TIER_1'
      | 'TIER_2'
      | 'TIER_3'
      | 'TIER_4'
      | 'TIER_5'
      | 'TIER_6'
      | 'TIER_7'
      | 'TIER_8'
      | 'TIER_9'
      | 'TIER_10'
    > = [
      'TIER_1',
      'TIER_2',
      'TIER_3',
      'TIER_4',
      'TIER_5',
      'TIER_6',
      'TIER_7',
      'TIER_8',
      'TIER_9',
      'TIER_10',
    ];

    const zeroLimits = {
      singleMint: 0,
      dailyMint: 0,
      monthlyMint: 0,
      minimumSingleMint: 10,
      singleRedemption: 0,
      dailyRedemption: 0,
      monthlyRedemption: 0,
      minimumSingleRedemption: 10,
      minimumDeposit: 0,
      isActive: true,
    };

    for (const tier of tiers) {
      const existing = await this.prisma.kycTierLimit.findUnique({
        where: { tier },
      });
      if (!existing) {
        const tierDefaults =
          BootstrapService.KYC_TIER_DEFAULTS[
            tier as keyof typeof BootstrapService.KYC_TIER_DEFAULTS
          ];
        const limits = tierDefaults
          ? { ...tierDefaults, isActive: true }
          : zeroLimits;
        await this.prisma.kycTierLimit.create({
          data: {
            tier,
            ...limits,
          },
        });
      }
    }
  }

  /**
   * Initialize default cleanup settings (cron schedules). One row id='default'.
   */
  private async initializeCleanupSettings(): Promise<void> {
    const existing = await this.prisma.cleanupSettings.findUnique({
      where: { id: 'default' },
    });
    if (existing) {
      return;
    }
    await this.prisma.cleanupSettings.create({
      data: {
        id: 'default',
        createdBy: null, // bootstrap (system)
      },
    });
  }

  private loadBanksFromDataOrFallback(): Array<{
    name: string;
    value: string;
  }> {
    const fromFile = this.loadBootstrapJson<
      Array<{ name?: string; value?: string }>
    >('supported-banks.json');
    if (Array.isArray(fromFile) && fromFile.length > 0) {
      return fromFile
        .filter((b) => b.name != null && b.value != null)
        .map((b) => ({ name: String(b.name), value: String(b.value) }));
    }
    return [...BootstrapService.SUPPORTED_BANKS_SEED];
  }

  /** Default list of supported banks (Ghana) for deposit/redemption. */
  private static readonly SUPPORTED_BANKS_SEED = [
    { name: 'Absa Bank Ghana', value: 'absa' },
    { name: 'Access Bank Ghana', value: 'access-bank-ghana' },
    { name: 'CalBank', value: 'calbank' },
    { name: 'Ecobank Ghana', value: 'ecobank-ghana' },
    { name: 'Fidelity Bank Ghana', value: 'fidelity-bank-ghana' },
    { name: 'GCB Bank', value: 'gcb-bank' },
    { name: 'Republic Bank Ghana', value: 'republic-bank-ghana' },
    { name: 'Société Générale Ghana', value: 'societe-generale-ghana' },
    {
      name: 'Standard Chartered Bank Ghana',
      value: 'standard-chartered-ghana',
    },
    { name: 'Stanbic Bank Ghana', value: 'stanbic-bank-ghana' },
    { name: 'United Bank for Africa Ghana', value: 'uba-ghana' },
    { name: 'Zenith Bank Ghana', value: 'zenith-bank-ghana' },
  ] as const;

  /**
   * Seed supported banks from data/supported-banks.json only. Falls back to built-in list if file missing/invalid.
   */
  private async initializeSupportedBanks(): Promise<void> {
    const banks = this.loadBanksFromDataOrFallback();
    await this.prisma.supportedBank.createMany({
      data: banks.map((b) => ({ name: b.name, value: b.value })),
      skipDuplicates: true,
    });
  }

  /** Valid PaymentMethod values for bootstrap payment accounts */
  private static readonly PAYMENT_METHODS = new Set<string>([
    'BANK_TRANSFER',
    'MOBILE_MONEY',
    'CARD',
  ]);

  private loadPaymentAccountsFromData(): Array<{
    type: string;
    provider: string;
    accountName: string;
    accountNumber: string;
    currency?: string;
    instructions?: string;
  }> {
    const fromFile = this.loadBootstrapJson<unknown>('payment-accounts.json');
    if (Array.isArray(fromFile) && fromFile.length > 0) {
      return fromFile as Array<{
        type: string;
        provider: string;
        accountName: string;
        accountNumber: string;
        currency?: string;
        instructions?: string;
      }>;
    }
    return [];
  }

  /**
   * Seed payment accounts from data/payment-accounts.json only. Skips if file missing or empty.
   * type must be BANK_TRANSFER | MOBILE_MONEY | CARD. Skips duplicates by type+accountName+accountNumber.
   */
  private async initializePaymentAccounts(): Promise<void> {
    const items = this.loadPaymentAccountsFromData();
    if (!Array.isArray(items) || items.length === 0) {
      return;
    }
    for (const item of items) {
      if (
        !item.type ||
        !item.provider ||
        !item.accountName ||
        !item.accountNumber
      ) {
        continue;
      }
      if (!BootstrapService.PAYMENT_METHODS.has(item.type)) {
        continue;
      }
      const existing = await this.prisma.paymentAccount.findFirst({
        where: {
          type: item.type as 'BANK_TRANSFER' | 'MOBILE_MONEY' | 'CARD',
          accountName: item.accountName,
          accountNumber: item.accountNumber,
        },
      });
      if (existing) {
        continue;
      }
      await this.prisma.paymentAccount.create({
        data: {
          type: item.type as 'BANK_TRANSFER' | 'MOBILE_MONEY' | 'CARD',
          provider: item.provider,
          accountName: item.accountName,
          accountNumber: item.accountNumber,
          currency: item.currency ?? 'GHS',
          instructions: item.instructions ?? null,
          isActive: true,
        },
      });
    }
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
