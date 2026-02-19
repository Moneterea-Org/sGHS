import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { PrismaService } from '../prisma/prisma.service';
import { CleanupSettingsService } from './cleanup-settings.service';
import { RedemptionArchivingService } from '../redeem/redemption-archiving.service';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';

@Injectable()
export class CleanupService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CleanupService.name);
  private readonly schedulers: Map<string, CronJob> = new Map();

  constructor(
    private readonly prisma: PrismaService,
    private readonly cleanupSettingsService: CleanupSettingsService,
    @Inject(forwardRef(() => RedemptionArchivingService))
    private readonly redemptionArchivingService: RedemptionArchivingService,
    private readonly schedulerRegistry: SchedulerRegistry,
  ) { }

  async onModuleInit() {
    await this.initializeSchedulers();
  }

  async onModuleDestroy() {
    // Stop all cron jobs
    for (const [name, job] of this.schedulers) {
      job.stop();
      this.logger.log(`Stopped cleanup scheduler: ${name}`);
    }
  }

  /**
   * Reschedule all cleanup jobs based on the latest settings.
   * This is a stub to satisfy type checking. Implement as needed.
   */
  async rescheduleJobs(): Promise<void> {
    // TODO: Implement job rescheduling logic here
    this.logger.log('Rescheduling cleanup jobs (stub implementation)');
    return;
  }

  private async initializeSchedulers() {
    try {
      const settings = await this.cleanupSettingsService.getSettings();

      this.scheduleJob('loginAttempts', settings.loginAttemptsCron, () =>
        this.cleanOldLoginAttempts(),
      );
      this.scheduleJob('auditLogs', settings.auditLogsCron, () =>
        this.cleanOldAuditLogs(),
      );
      this.scheduleJob('refreshTokens', settings.refreshTokensCron, () =>
        this.cleanExpiredRefreshTokens(),
      );
      this.scheduleJob('signupTokens', settings.signupTokensCron, () =>
        this.cleanExpiredSignupTokens(),
      );
      this.scheduleJob('recentActivities', settings.recentActivitiesCron, () =>
        this.cleanOldRecentActivities(),
      );
      this.scheduleJob('failedLoginReset', settings.failedLoginResetCron, () =>
        this.resetOldFailedLoginAttempts(),
      );
      this.scheduleJob('passwordExpiry', settings.passwordExpiryCron, () =>
        this.notifyPasswordExpiringSoon(),
      );
      this.scheduleJob(
        'orphanedDocuments',
        settings.orphanedDocumentsCron,
        () => this.cleanOrphanedDocuments(),
      );
      this.scheduleJob('databaseOptimize', settings.databaseOptimizeCron, () =>
        this.optimizeDatabase(),
      );
      this.scheduleJob('anonymizeStaff', settings.anonymizeStaffCron, () =>
        this.anonymizeOldDeactivatedStaff(),
      );
      this.scheduleJob('archiveRedemptions', '0 2 * * *', () =>
        this.archiveOldRedemptions(),
      ); // Daily at 2 AM

      this.logger.log('Cleanup schedulers initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize cleanup schedulers:', error);
    }
  }

  private scheduleJob(
    name: string,
    cronExpression: string,
    job: () => Promise<any>,
  ) {
    try {
      // Stop existing job if running
      const existing = this.schedulers.get(name);
      if (existing) {
        existing.stop();
      }

      // Create new job
      const newJob = new CronJob(cronExpression, async () => {
        try {
          await job();
        } catch (error) {
          this.logger.error(`Error in cleanup job ${name}:`, error);
        }
      });

      newJob.start();
      this.schedulers.set(name, newJob);
      // Successfully scheduled cleanup job
    } catch (error) {
      this.logger.error(`Failed to schedule cleanup job ${name}:`, error);
    }
  }

  async getCurrentSettings() {
    return this.cleanupSettingsService.getSettings();
  }

  /**
   * Archive old initiated redemptions (30+ days old)
   */
  async archiveOldRedemptions(
    daysOld: number = 30,
  ): Promise<{ archived: number; totalFound: number }> {
    try {
      const result =
        await this.redemptionArchivingService.archiveOldInitiatedRedemptions(
          daysOld,
        );
      this.logger.log(
        `Archived ${result.archived} old redemptions (${daysOld}+ days old)`,
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to archive old redemptions:', error);
      throw error;
    }
  }

  //  LOGIN ATTEMPTS
  async cleanOldLoginAttempts() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 90); // 90-day retention

    try {
      const result = await this.prisma.loginAttempt.deleteMany({
        where: {
          createdAt: { lt: cutoff },
        },
      });

      return result.count;
    } catch (error) {
      this.logger.error('Failed to clean old login attempts:', error);
      throw error;
    }
  }

  //  AUDIT LOGS
  async cleanOldAuditLogs() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 365); // 1-year retention for audit logs

    try {
      const result = await this.prisma.auditLog.deleteMany({
        where: {
          timestamp: { lt: cutoff },
          // Keep critical actions forever
          action: {
            notIn: [
              AuditAction.ROLE_CHANGE,
              AuditAction.PERMISSION_CHANGE,
              AuditAction.STAFF_DELETE,
              AuditAction.ACCOUNT_LOCKED,
              AuditAction.MFA_DISABLE,
            ],
          },
        },
      });

      return result.count;
    } catch (error) {
      this.logger.error('Failed to clean old audit logs:', error);
      throw error;
    }
  }

  //  REFRESH TOKENS
  async cleanExpiredRefreshTokens() {
    const now = new Date();

    try {
      const result = await this.prisma.refreshToken.deleteMany({
        where: {
          expiresAt: { lt: now },
        },
      });

      // Successfully cleaned expired refresh tokens
      return result.count;
    } catch (error) {
      this.logger.error('Failed to clean expired refresh tokens:', error);
      throw error;
    }
  }

  //  SIGNUP TOKENS
  async cleanExpiredSignupTokens() {
    const now = new Date();

    try {
      const result = await this.prisma.signupToken.deleteMany({
        where: {
          OR: [
            { expiresAt: { lt: now } },
            // Delete used tokens older than 30 days
            {
              isUsed: true,
              usedAt: {
                lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
              },
            },
          ],
        },
      });

      // Successfully cleaned expired/old signup tokens
      return result.count;
    } catch (error) {
      this.logger.error('Failed to clean signup tokens:', error);
      throw error;
    }
  }

  //  RECENT ACTIVITIES
  async cleanOldRecentActivities() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30); // Keep only last 30 days

    try {
      const result = await this.prisma.recentActivity.deleteMany({
        where: {
          timestamp: { lt: cutoff },
        },
      });

      // Successfully cleaned old recent activities
      return result.count;
    } catch (error) {
      this.logger.error('Failed to clean old recent activities:', error);
      throw error;
    }
  }

  //  DEACTIVATED STAFF
  async anonymizeOldDeactivatedStaff() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 730); // 2 years after deactivation

    try {
      const staffToAnonymize = await this.prisma.staff.findMany({
        where: {
          deactivatedAt: {
            lt: cutoff,
          },
          status: 'INACTIVE',
        },
        select: { id: true, email: true },
      });

      let count = 0;
      for (const staff of staffToAnonymize) {
        await this.prisma.staff.update({
          where: { id: staff.id },
          data: {
            email: `anonymized_${staff.id}@deleted.local`,
            firstName: 'Anonymized',
            lastName: 'User',
            phone: null,
            address: null,
            bio: null,
            profileImage: null,
            emergencyContactName: null,
            emergencyContactPhone: null,
            emergencyContactRelationship: null,
            lastIpAddress: null,
            lastUserAgent: null,
            allowedIPs: [],
          },
        });
        count++;
      }

      // Successfully anonymized old deactivated staff accounts
      return count;
    } catch (error) {
      this.logger.error('Failed to anonymize old staff:', error);
      throw error;
    }
  }

  //  FAILED LOGIN ATTEMPTS RESET
  async resetOldFailedLoginAttempts() {
    const cutoff = new Date();
    cutoff.setHours(cutoff.getHours() - 24); // Reset after 24 hours

    try {
      const result = await this.prisma.staff.updateMany({
        where: {
          failedLoginAttempts: { gt: 0 },
          lastLogin: { lt: cutoff },
        },
        data: {
          failedLoginAttempts: 0,
        },
      });

      this.logger.log(
        `✓ Reset failed login attempts for ${result.count} staff.`,
      );
      return result.count;
    } catch (error) {
      this.logger.error('Failed to reset failed login attempts:', error);
      throw error;
    }
  }

  //  PASSWORD EXPIRY NOTIFICATIONS
  async notifyPasswordExpiringSoon() {
    const expiryThreshold = new Date();
    expiryThreshold.setDate(expiryThreshold.getDate() + 7); // 7 days before expiry

    try {
      const staffWithExpiringPasswords = await this.prisma.staff.findMany({
        where: {
          passwordExpiry: {
            gte: new Date(),
            lte: expiryThreshold,
          },
          status: 'ACTIVE',
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          passwordExpiry: true,
        },
      });

      // TODO: Send email notifications
      this.logger.log(
        `✓ Found ${staffWithExpiringPasswords.length} staff with passwords expiring soon.`,
      );

      // You can integrate with an email service here
      // for (const staff of staffWithExpiringPasswords) {
      //   await this.emailService.sendPasswordExpiryNotification(staff);
      // }

      return staffWithExpiringPasswords.length;
    } catch (error) {
      this.logger.error('Failed to notify password expiry:', error);
      throw error;
    }
  }

  //  ORPHANED DOCUMENTS CLEANUP
  async cleanOrphanedDocuments() {
    try {
      // Find documents linked to deleted staff
      const orphanedDocs = await this.prisma.staffDocument.findMany({
        where: {
          staff: {
            status: 'INACTIVE',
            deactivatedAt: {
              lt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000), // 1 year
            },
          },
        },
      });

      // Delete the documents (add actual file deletion logic)
      const result = await this.prisma.staffDocument.deleteMany({
        where: {
          id: { in: orphanedDocs.map((doc) => doc.id) },
        },
      });

      // Successfully deleted orphaned staff documents
      return result.count;
    } catch (error) {
      this.logger.error('Failed to clean orphaned documents:', error);
      throw error;
    }
  }

  //  DATABASE OPTIMIZATION
  async optimizeDatabase() {
    try {
      // PostgreSQL VACUUM and ANALYZE
      await this.prisma.$executeRawUnsafe('VACUUM ANALYZE;');

      // Database optimization completed
    } catch (error) {
      this.logger.error('Failed to optimize database:', error);
      throw error;
    }
  }

  //  MANUAL CLEANUP TRIGGERS
  /**
   * Manual cleanup of all expired data
   * Can be called via API endpoint for admin users
   */
  async cleanupAll() {
    this.logger.log('Starting comprehensive cleanup...');

    const results = {
      loginAttempts: await this.cleanOldLoginAttempts(),
      auditLogs: await this.cleanOldAuditLogs(),
      refreshTokens: await this.cleanExpiredRefreshTokens(),
      signupTokens: await this.cleanExpiredSignupTokens(),
      recentActivities: await this.cleanOldRecentActivities(),
      failedLoginResets: await this.resetOldFailedLoginAttempts(),
      orphanedDocuments: await this.cleanOrphanedDocuments(),
    };

    this.logger.log('Comprehensive cleanup completed');
    return results;
  }

  /**
   * Get cleanup statistics
   */
  async getCleanupStats() {
    const cutoffs = {
      loginAttempts: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
      auditLogs: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
      recentActivities: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    };

    const stats = {
      oldLoginAttempts: await this.prisma.loginAttempt.count({
        where: { createdAt: { lt: cutoffs.loginAttempts } },
      }),
      oldAuditLogs: await this.prisma.auditLog.count({
        where: {
          timestamp: { lt: cutoffs.auditLogs },
          action: {
            notIn: ['ROLE_CHANGE', 'PERMISSION_CHANGE', 'STAFF_DELETE'],
          },
        },
      }),
      expiredRefreshTokens: await this.prisma.refreshToken.count({
        where: { expiresAt: { lt: new Date() } },
      }),
      expiredSignupTokens: await this.prisma.signupToken.count({
        where: { expiresAt: { lt: new Date() } },
      }),
      oldRecentActivities: await this.prisma.recentActivity.count({
        where: { timestamp: { lt: cutoffs.recentActivities } },
      }),
    };

    return stats;
  }
}
