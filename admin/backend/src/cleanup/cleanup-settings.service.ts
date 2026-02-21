import {
  Injectable,
  NotFoundException,
  Inject,
  forwardRef,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CronJob } from 'cron';
import { CleanupService } from './cleanup.service';

export interface CleanupSettingsData {
  id: string;
  loginAttemptsCron: string;
  auditLogsCron: string;
  refreshTokensCron: string;
  signupTokensCron: string;
  recentActivitiesCron: string;
  failedLoginResetCron: string;
  passwordExpiryCron: string;
  orphanedDocumentsCron: string;
  databaseOptimizeCron: string;
  anonymizeStaffCron: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string | null;
  updatedBy?: string | null;
}

export interface UpdateCleanupSettingsDto {
  loginAttemptsCron?: string;
  auditLogsCron?: string;
  refreshTokensCron?: string;
  signupTokensCron?: string;
  recentActivitiesCron?: string;
  failedLoginResetCron?: string;
  passwordExpiryCron?: string;
  orphanedDocumentsCron?: string;
  databaseOptimizeCron?: string;
  anonymizeStaffCron?: string;
}

@Injectable()
export class CleanupSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => CleanupService))
    private readonly cleanupService: CleanupService,
  ) {
    // Initialize table if it doesn't exist
    void this.initializeTable();
  }

  /**
   * Ensure the default row exists in the cleanup_settings table.
   * Uses Prisma so createdBy can be null when no staff exists (e.g. after bootstrap).
   */
  private async ensureDefaultRowExists(): Promise<void> {
    await this.initializeTable();
    const existing = await this.prisma.cleanupSettings.findUnique({
      where: { id: 'default' },
    });
    if (existing) {
      return;
    }
    const superAdmin = await this.prisma.staff.findFirst({
      where: {
        role: {
          name: 'Super Administrator',
          type: 'System',
        },
        deactivatedAt: null,
      },
      select: { id: true },
    });
    await this.prisma.cleanupSettings.create({
      data: {
        id: 'default',
        createdBy: superAdmin?.id ?? null,
      },
    });
  }

  private async initializeTable() {
    try {
      // Check if table exists
      const tableExists = await this.prisma.$queryRaw<{ exists: boolean }[]>`
        SELECT EXISTS (
          SELECT FROM information_schema.tables
          WHERE table_schema = 'public'
          AND table_name = 'cleanup_settings'
        ) as exists
      `;

      if (!tableExists[0].exists) {
        console.log('Creating cleanup_settings table...');

        // Create table using raw SQL
        await this.prisma.$executeRaw`
          CREATE TABLE "cleanup_settings" (
            "id" TEXT NOT NULL,
            "loginAttemptsCron" TEXT NOT NULL DEFAULT '0 0 * * *',
            "auditLogsCron" TEXT NOT NULL DEFAULT '0 0 * * 0',
            "refreshTokensCron" TEXT NOT NULL DEFAULT '0 * * * *',
            "signupTokensCron" TEXT NOT NULL DEFAULT '0 1 * * *',
            "recentActivitiesCron" TEXT NOT NULL DEFAULT '0 3 * * *',
            "failedLoginResetCron" TEXT NOT NULL DEFAULT '0 */6 * * *',
            "passwordExpiryCron" TEXT NOT NULL DEFAULT '0 9 * * *',
            "orphanedDocumentsCron" TEXT NOT NULL DEFAULT '0 3 * * 6',
            "databaseOptimizeCron" TEXT NOT NULL DEFAULT '0 5 1 * *',
            "anonymizeStaffCron" TEXT NOT NULL DEFAULT '0 4 1 * *',
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "createdBy" TEXT,
            "updatedBy" TEXT,

            CONSTRAINT "cleanup_settings_pkey" PRIMARY KEY ("id")
          );
        `;

        // Insert default row (createdBy null when no staff)
        const superAdmin = await this.prisma.staff.findFirst({
          where: {
            role: {
              name: 'Super Administrator',
              type: 'System',
            },
            deactivatedAt: null,
          },
          select: { id: true },
        });
        await this.prisma.cleanupSettings.create({
          data: {
            id: 'default',
            createdBy: superAdmin?.id ?? null,
          },
        });

        console.log('Cleanup settings table created successfully');
      }
    } catch (error) {
      console.error('Failed to initialize cleanup_settings table:', error);
    }
  }

  private validateCronExpression(cronExpression: string): boolean {
    try {
      // Try to create a CronJob to validate the expression
      new CronJob(cronExpression, () => { });
      return true;
    } catch (_error) {
      console.warn(
        `Invalid cron expression: "${cronExpression} - ${_error instanceof Error ? _error.message : 'Unknown error'}"`,
      );
      return false;
    }
  }

  async getSettings(): Promise<CleanupSettingsData> {
    // Ensure table and default row exist (e.g. before bootstrap, no row exists yet)
    await this.initializeTable();
    await this.ensureDefaultRowExists();

    const result = await this.prisma.$queryRaw<CleanupSettingsData[]>`
      SELECT * FROM "cleanup_settings" LIMIT 1
    `;

    const typedResult = result;
    if (typedResult.length === 0) {
      throw new NotFoundException('Cleanup settings not found');
    }

    return typedResult[0];
  }

  /**
   * Update cleanup settings with validation and audit
   */
  async updateSettings(
    updateData: UpdateCleanupSettingsDto,
    staffId: string,
  ): Promise<CleanupSettingsData> {
    // Ensure table and default row exist
    await this.ensureDefaultRowExists();

    // Validate all cron expressions in the update payload
    const validationErrors: string[] = [];
    for (const [key, value] of Object.entries(updateData)) {
      if (
        value !== undefined &&
        typeof value === 'string' &&
        !this.validateCronExpression(value)
      ) {
        validationErrors.push(`${key}: Invalid cron expression "${value}"`);
      }
    }
    if (validationErrors.length > 0) {
      throw new BadRequestException(validationErrors);
    }

    // Build dynamic SQL for updating only provided fields
    const setParts: string[] = [];
    const values: unknown[] = [];
    for (const [key, value] of Object.entries(updateData)) {
      if (value !== undefined) {
        setParts.push(`"${key}" = $${values.length + 1}`);
        values.push(value);
      }
    }
    // Always update audit fields
    setParts.push(`"updatedBy" = $${values.length + 1}`);
    values.push(staffId);
    setParts.push(`"updatedAt" = CURRENT_TIMESTAMP`);

    if (setParts.length === 2) {
      // Only audit fields, nothing to update
      throw new BadRequestException('No valid fields provided for update');
    }

    const sql = `UPDATE "cleanup_settings" SET ${setParts.join(', ')} WHERE "id" = 'default' RETURNING *`;
    const result = await this.prisma.$queryRawUnsafe<CleanupSettingsData[]>(
      sql,
      ...values,
    );
    if (!result || result.length === 0) {
      throw new NotFoundException('Cleanup settings not found');
    }
    return result[0];
  }

  async resetToDefaults(staffId: string): Promise<CleanupSettingsData> {
    // Ensure table and default row exist
    await this.ensureDefaultRowExists();

    // Validate default cron expressions (they should be valid, but double-check)
    const defaultCrons = {
      loginAttemptsCron: '0 0 * * *',
      auditLogsCron: '0 0 * * 0',
      refreshTokensCron: '0 * * * *',
      signupTokensCron: '0 1 * * *',
      recentActivitiesCron: '0 3 * * *',
      failedLoginResetCron: '0 */6 * * *',
      passwordExpiryCron: '0 9 * * *',
      orphanedDocumentsCron: '0 3 * * 6',
      databaseOptimizeCron: '0 5 1 * *',
      anonymizeStaffCron: '0 4 1 * *',
    };

    const validationErrors: string[] = [];
    Object.entries(defaultCrons).forEach(([key, value]) => {
      if (!this.validateCronExpression(value)) {
        validationErrors.push(
          `${key}: Invalid default cron expression "${value}"`,
        );
      }
    });

    if (validationErrors.length > 0) {
      throw new BadRequestException(
        'Default cron expressions are invalid: ' + validationErrors.join(', '),
      );
    }

    // Check if settings exist
    const existingResult = await this.prisma.$queryRaw<CleanupSettingsData[]>`
      SELECT * FROM "cleanup_settings" WHERE "id" = 'default'
    `;

    if (existingResult.length === 0) {
      throw new NotFoundException('Cleanup settings not found');
    }

    const sql = `UPDATE "cleanup_settings" SET "loginAttemptsCron" = '0 0 * * *', "auditLogsCron" = '0 0 * * 0', "refreshTokensCron" = '0 * * * *', "signupTokensCron" = '0 1 * * *', "recentActivitiesCron" = '0 3 * * *', "failedLoginResetCron" = '0 */6 * * *', "passwordExpiryCron" = '0 9 * * *', "orphanedDocumentsCron" = '0 3 * * 6', "databaseOptimizeCron" = '0 5 1 * *', "anonymizeStaffCron" = '0 4 1 * *', "updatedBy" = $1, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = 'default' RETURNING *`;
    const result = await this.prisma.$queryRawUnsafe(sql, staffId);

    const typedResult = result as CleanupSettingsData[];
    if (typedResult.length === 0) {
      throw new NotFoundException('Cleanup settings not found');
    }

    // Reschedule jobs with default settings
    await this.cleanupService.rescheduleJobs();

    return typedResult[0];
  }
}
