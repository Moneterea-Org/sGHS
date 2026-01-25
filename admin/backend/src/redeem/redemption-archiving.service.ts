import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';

@Injectable()
export class RedemptionArchivingService {
  private readonly logger = new Logger(RedemptionArchivingService.name);
  private statsCache: {
    data: {
      totalInitiated: number;
      archivableWithin7Days: number;
      archivableWithin30Days: number;
      archivableWithin90Days: number;
    };
    timestamp: number;
    ttl: number;
  } | null = null;

  constructor(private readonly prisma: PrismaService) {
    // Enum will be initialized lazily on first use
  }

  private clearStatsCache() {
    this.statsCache = null;
  }

  private async initializeEnum(): Promise<void> {
    try {
      // Use a simple test query to check if ARCHIVED enum value exists
      // This is much faster than querying system tables
      await this.prisma.$executeRaw`
        UPDATE "redeem_transactions"
        SET "status" = 'ARCHIVED'
        WHERE "id" = 'non-existent-id' AND "status" = 'ARCHIVED'
      `;
      // If we get here, ARCHIVED enum value exists
    } catch (error) {
      // If the error is about invalid enum value, we need to add it
      if (
        error instanceof Error &&
        error.message.includes('invalid input value for enum')
      ) {
        this.logger.log('Adding ARCHIVED value to redeem_status enum...');
        try {
          await this.prisma
            .$executeRaw`ALTER TYPE "redeem_status" ADD VALUE 'ARCHIVED';`;
          this.logger.log('Successfully added ARCHIVED to redeem_status enum');
        } catch (alterError) {
          this.logger.warn(
            'Could not add ARCHIVED to enum (might already exist):',
            alterError instanceof Error
              ? alterError.message
              : String(alterError),
          );
        }
      }
    }
  }

  /**
   * Archive old initiated redemptions (AWAITING_SGHS status) that are older than specified days
   */
  async archiveOldInitiatedRedemptions(
    olderThanDays: number = 30,
    staffId?: string,
  ): Promise<{ archived: number; totalFound: number }> {
    // Initialize enum if needed
    await this.initializeEnum();

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    this.logger.log(
      `Archiving initiated redemptions older than ${olderThanDays} days (before ${cutoffDate.toISOString()})`,
    );

    // Use a transaction for atomicity
    const result = await this.prisma.$transaction(async (tx) => {
      // Get count of redemptions to archive
      const totalFound = await tx.redeemTransaction.count({
        where: {
          status: 'AWAITING_SGHS',
          createdAt: { lt: cutoffDate },
        },
      });

      if (totalFound === 0) {
        return { archived: 0, totalFound: 0 };
      }

      this.logger.log(
        `Found ${totalFound} old initiated redemptions to archive`,
      );

      // Archive the redemptions using raw SQL (Prisma client not updated with ARCHIVED enum)
      const archiveResult = await tx.$executeRaw`
        UPDATE "redeem_transactions"
        SET "status" = 'ARCHIVED',
            "failureReason" = ${`Archived automatically after ${olderThanDays} days of inactivity`},
            "updatedAt" = CURRENT_TIMESTAMP
        WHERE "status" = 'AWAITING_SGHS'
          AND "createdAt" < ${cutoffDate}
      `;

      // Create audit log if staffId provided
      if (staffId && archiveResult > 0) {
        await tx.auditLog.create({
          data: {
            action: AuditAction.REDEMPTION_ARCHIVED,
            resource: 'RedeemTransaction',
            resourceId: `bulk-${Date.now()}`, // Bulk operation identifier
            description: `Archived ${archiveResult} old initiated redemptions (older than ${olderThanDays} days)`,
            ipAddress: 'system',
            userAgent: 'RedemptionArchivingService',
            status: 'success',
            metadata: {
              archivedCount: archiveResult,
              daysThreshold: olderThanDays,
              operation: 'bulk_auto_archive',
            },
          },
        });
      }

      return { archived: archiveResult, totalFound };
    });

    this.logger.log(
      `Successfully archived ${result.archived} initiated redemptions`,
    );

    // Clear cache to ensure fresh statistics
    this.clearStatsCache();

    return result;
  }

  /**
   * Archive specific redemptions by IDs
   */
  async archiveSpecificRedemptions(
    redemptionIds: string[],
    reason: string,
    staffId: string,
  ): Promise<number> {
    // Initialize enum if needed
    await this.initializeEnum();

    this.logger.log(
      `Archiving ${redemptionIds.length} specific redemptions by staff ${staffId}`,
    );

    // Use transaction for atomicity
    const result = await this.prisma.$transaction(async (tx) => {
      // Archive the redemptions using raw SQL (Prisma client not updated with ARCHIVED enum)
      const archiveResult = await tx.$executeRaw`
        UPDATE "redeem_transactions"
        SET "status" = 'ARCHIVED',
            "failureReason" = ${reason},
            "updatedAt" = CURRENT_TIMESTAMP
        WHERE "id" = ANY(${redemptionIds}::text[])
          AND "status" = 'AWAITING_SGHS'
      `;

      // Get the archived redemptions for audit logging using raw SQL
      const archivedRedemptions = await tx.$queryRaw<
        { id: string; userId: string }[]
      >`
        SELECT "id", "userId" FROM "redeem_transactions"
        WHERE "id" = ANY(${redemptionIds}::text[])
          AND "status" = 'ARCHIVED'
      `;

      // Create audit logs for each archived redemption
      const auditLogs = archivedRedemptions.map((redemption) => ({
        action: AuditAction.REDEMPTION_ARCHIVED,
        resource: 'RedeemTransaction',
        resourceId: redemption.id,
        description: `Archived redemption ${redemption.id}: ${reason}`,
        ipAddress: 'system',
        userAgent: 'RedemptionArchivingService',
        status: 'success' as const,
        metadata: {
          reason: reason,
          oldStatus: 'AWAITING_SGHS',
          newStatus: 'ARCHIVED',
          operation: 'manual_archive',
        },
      }));

      await tx.auditLog.createMany({
        data: auditLogs,
      });

      return archiveResult;
    });

    // Clear cache to ensure fresh statistics
    this.clearStatsCache();

    return result;
  }

  /**
   * Get statistics about archivable redemptions
   */
  async getArchivingStats(): Promise<{
    totalInitiated: number;
    archivableWithin7Days: number;
    archivableWithin30Days: number;
    archivableWithin90Days: number;
  }> {
    // Initialize enum if needed
    await this.initializeEnum();

    // Check cache (30 seconds TTL)
    const now = Date.now();
    if (this.statsCache && now - this.statsCache.timestamp < 30000) {
      return this.statsCache.data;
    }

    const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const ninetyDaysAgo = new Date(now - 90 * 24 * 60 * 60 * 1000);

    // Use separate count queries for better readability and maintainability
    const [
      totalInitiated,
      archivableWithin7Days,
      archivableWithin30Days,
      archivableWithin90Days,
    ] = await Promise.all([
      this.prisma.redeemTransaction.count({
        where: { status: 'AWAITING_SGHS' },
      }),
      this.prisma.redeemTransaction.count({
        where: {
          status: 'AWAITING_SGHS',
          createdAt: { lt: sevenDaysAgo },
        },
      }),
      this.prisma.redeemTransaction.count({
        where: {
          status: 'AWAITING_SGHS',
          createdAt: { lt: thirtyDaysAgo },
        },
      }),
      this.prisma.redeemTransaction.count({
        where: {
          status: 'AWAITING_SGHS',
          createdAt: { lt: ninetyDaysAgo },
        },
      }),
    ]);

    const data = {
      totalInitiated,
      archivableWithin7Days,
      archivableWithin30Days,
      archivableWithin90Days,
    };

    // Cache the result
    this.statsCache = {
      data,
      timestamp: now,
      ttl: 30000, // 30 seconds
    };

    return data;
  }

  /**
   * Get a preview of redemptions that would be archived
   */
  async getArchivableRedemptionsPreview(
    olderThanDays: number = 30,
    limit: number = 50,
  ): Promise<
    Array<{
      id: string;
      userId: string;
      userEmail: string;
      createdAt: Date;
      cryptoAmount: number;
      fiatAmount: number;
      daysOld: number;
    }>
  > {
    // Initialize enum if needed
    await this.initializeEnum();

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const redemptions = await this.prisma.redeemTransaction.findMany({
      where: {
        status: 'AWAITING_SGHS',
        createdAt: { lt: cutoffDate },
      },
      include: {
        user: {
          select: {
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
      take: limit,
    });

    const now = new Date();
    return redemptions.map((r) => {
      const daysOld = Math.floor(
        (now.getTime() - r.createdAt.getTime()) / (1000 * 60 * 60 * 24),
      );
      return {
        id: r.id,
        userId: r.userId,
        userEmail: r.user.email,
        createdAt: r.createdAt,
        cryptoAmount: Number(r.cryptoAmount),
        fiatAmount: Number(r.fiatAmount),
        daysOld,
      };
    });
  }
}
