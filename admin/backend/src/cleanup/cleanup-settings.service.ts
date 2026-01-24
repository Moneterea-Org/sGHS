import {
  Injectable,
  NotFoundException,
  Inject,
  forwardRef,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CronJob } from 'cron';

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
  createdBy: string;
  updatedBy?: string;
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
    @Inject(forwardRef(() => 'CleanupService'))
    private readonly cleanupService: any,
  ) {
    // Initialize table if it doesn't exist
    this.initializeTable();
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
            "createdBy" TEXT NOT NULL,
            "updatedBy" TEXT,

            CONSTRAINT "cleanup_settings_pkey" PRIMARY KEY ("id")
          );
        `;

        // Get super admin ID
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

        const creatorId = superAdmin?.id || 'system';

        // Insert default settings
        await this.prisma.$executeRaw`
          INSERT INTO "cleanup_settings" ("id", "createdBy")
          VALUES ('default', ${creatorId});
        `;

        console.log('Cleanup settings table created successfully');
      }
    } catch (error) {
      console.error('Failed to initialize cleanup_settings table:', error);
    }
  }

  private validateCronExpression(cronExpression: string): boolean {
    try {
      // Try to create a CronJob to validate the expression
      new CronJob(cronExpression, () => {});
      return true;
    } catch (error) {
      return false;
    }
  }

  async getSettings(): Promise<CleanupSettingsData> {
    // Ensure table exists
    await this.initializeTable();

    const result = await this.prisma.$queryRaw<CleanupSettingsData[]>`
      SELECT * FROM "cleanup_settings" LIMIT 1
    `;

    const typedResult = result;
    if (typedResult.length === 0) {
      throw new NotFoundException('Cleanup settings not found');
    }

    return typedResult[0];
  }

  async updateSettings(
    updateData: UpdateCleanupSettingsDto,
    staffId: string,
  ): Promise<CleanupSettingsData> {
    // Ensure table exists
    await this.initializeTable();

    // Check if settings exist
    const existingResult = await this.prisma.$queryRaw<CleanupSettingsData[]>`
      SELECT * FROM "cleanup_settings" WHERE "id" = 'default'
    `;

    if (existingResult.length === 0) {
      throw new NotFoundException('Cleanup settings not found');
    }

    // Validate all cron expressions
    const validationErrors: string[] = [];
    Object.entries(updateData).forEach(([key, value]) => {
      if (value !== undefined && !this.validateCronExpression(value)) {
        validationErrors.push(`${key}: Invalid cron expression "${value}"`);
      }
    });

    if (validationErrors.length > 0) {
      throw new BadRequestException(validationErrors);
    }

    const setParts: string[] = [];
    const values: any[] = [];

    Object.entries(updateData).forEach(([key, value]) => {
      if (value !== undefined) {
        setParts.push(`"${key}" = $${values.length + 1}`);
        values.push(value);
      }
    });

    setParts.push(`"updatedBy" = $${values.length + 1}`);
    values.push(staffId);

    setParts.push(`"updatedAt" = CURRENT_TIMESTAMP`);

    const sql = `UPDATE "cleanup_settings" SET ${setParts.join(', ')} WHERE "id" = 'default' RETURNING *`;

    const result = await this.prisma.$queryRawUnsafe<CleanupSettingsData[]>(
      sql,
      ...values,
    );

    const typedResult = result;
    if (typedResult.length === 0) {
      throw new NotFoundException('Cleanup settings not found');
    }

    return typedResult[0];
  }

  async resetToDefaults(staffId: string): Promise<CleanupSettingsData> {
    // Ensure table exists
    await this.initializeTable();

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
    if (
      this.cleanupService &&
      typeof this.cleanupService.rescheduleJobs === 'function'
    ) {
      await this.cleanupService.rescheduleJobs();
    }

    return typedResult[0];
  }
}
