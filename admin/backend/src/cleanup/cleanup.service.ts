import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';

@Injectable()
export class CleanupService {
  private readonly logger = new Logger(CleanupService.name);

  constructor(private readonly prisma: PrismaService) {}

  //  LOGIN ATTEMPTS
  // Run daily at midnight
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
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
  // Run weekly on Sunday at 2 AM
  @Cron(CronExpression.EVERY_WEEK)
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
  // Run every hour
  @Cron(CronExpression.EVERY_HOUR)
  async cleanExpiredRefreshTokens() {
    const now = new Date();

    try {
      const result = await this.prisma.refreshToken.deleteMany({
        where: {
          expiresAt: { lt: now },
        },
      });

      this.logger.log(`✓ Deleted ${result.count} expired refresh tokens.`);
      return result.count;
    } catch (error) {
      this.logger.error('Failed to clean expired refresh tokens:', error);
      throw error;
    }
  }

  //  SIGNUP TOKENS
  // Run daily at 1 AM
  @Cron('0 1 * * *')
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

      this.logger.log(`✓ Deleted ${result.count} expired/old signup tokens.`);
      return result.count;
    } catch (error) {
      this.logger.error('Failed to clean signup tokens:', error);
      throw error;
    }
  }

  //  RECENT ACTIVITIES
  // Run daily at 3 AM
  @Cron('0 3 * * *')
  async cleanOldRecentActivities() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30); // Keep only last 30 days

    try {
      const result = await this.prisma.recentActivity.deleteMany({
        where: {
          timestamp: { lt: cutoff },
        },
      });

      this.logger.log(`✓ Deleted ${result.count} old recent activities.`);
      return result.count;
    } catch (error) {
      this.logger.error('Failed to clean old recent activities:', error);
      throw error;
    }
  }

  //  DEACTIVATED STAFF
  // Run monthly on the 1st at 4 AM
  @Cron('0 4 1 * *')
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

      this.logger.log(`✓ Anonymized ${count} old deactivated staff accounts.`);
      return count;
    } catch (error) {
      this.logger.error('Failed to anonymize old staff:', error);
      throw error;
    }
  }

  //  FAILED LOGIN ATTEMPTS RESET
  // Run every 6 hours
  @Cron(CronExpression.EVERY_6_HOURS)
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
  // Run daily at 9 AM
  @Cron('0 9 * * *')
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
  // Run weekly on Saturday at 3 AM
  @Cron('0 3 * * 6')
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

      this.logger.log(`✓ Deleted ${result.count} orphaned staff documents.`);
      return result.count;
    } catch (error) {
      this.logger.error('Failed to clean orphaned documents:', error);
      throw error;
    }
  }

  //  DATABASE OPTIMIZATION
  // Run monthly on the 1st at 5 AM
  @Cron('0 5 1 * *')
  async optimizeDatabase() {
    try {
      // PostgreSQL VACUUM and ANALYZE
      await this.prisma.$executeRawUnsafe('VACUUM ANALYZE;');

      this.logger.log('✓ Database optimization completed.');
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

    this.logger.log('✓ Comprehensive cleanup completed:', results);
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
