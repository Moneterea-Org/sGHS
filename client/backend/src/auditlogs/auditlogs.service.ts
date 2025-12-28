import {
  NotFoundException,
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateAuditLogDto } from './dto/auditlogs.dto';
import {
  AuditLogMetadata,
  AuditLogPayload,
  ActivityLogPayload,
  AuditLogDetailContext,
} from 'src/@types/auditlogs/audit-log.type';
import { AuditLog } from '../../prisma/generated';

@Injectable()
export class AuditLogsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Creates an audit log entry for a specific action.
   * @param data The audit log data including userId, action, and other details.
   */
  async createAuditLog(dto: CreateAuditLogDto): Promise<AuditLog> {
    const severity = this.resolveSeverity(dto);

    try {
      return await this.prisma.auditLog.create({
        data: {
          userId: dto.userId ?? undefined,
          staffId: dto.staffId ?? undefined,
          action: dto.action,
          description: dto.description,
          resource: dto.resource,
          resourceId: dto.resourceId,
          ipAddress: dto.ipAddress,
          userAgent: dto.userAgent,
          status: dto.status,
          severity,
          metadata: dto.metadata as AuditLogMetadata,
          timestamp: new Date(),
        },
      });
    } catch (error: unknown) {
      throw new BadRequestException(' audit log', {
        cause: error instanceof Error ? error : undefined,
      });
    }
  }

  /**
   * Basic severity logic (you can adjust this as needed).
   */
  private resolveSeverity(dto: CreateAuditLogDto): 'low' | 'medium' | 'high' {
    if (dto.severity) return dto.severity;

    if (
      dto.status === 'failed' ||
      dto.action.includes('delete') ||
      dto.action.includes('permission')
    ) {
      return 'high';
    }

    if (dto.action.includes('update') || dto.action.includes('login')) {
      return 'medium';
    }

    return 'low';
  }

  /**
   * Retrieves audit logs for a specific user member.
   * @param userId The ID of the user member.
   * @returns An array of audit log entries.
   */
  async getAuditLogs(userId: string): Promise<AuditLogPayload[]> {
    // Verify user exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException(`user member with id ${userId} not found`);
    }

    // Fetch audit logs including the related user Actor
    const rawAuditLogs = await this.prisma.auditLog.findMany({
      where: { userId },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: { timestamp: 'desc' },
    });

    // Prepare and Transform data for frontend compatibility
    const auditLogs: AuditLogPayload[] = rawAuditLogs.map((log) => {
      const userActor = log.user;

      // Simple Heuristic for Severity
      let severity: 'low' | 'medium' | 'high' = 'low';
      if (
        log.status === 'failed' ||
        log.action.includes('permission') ||
        log.action.includes('delete')
      ) {
        severity = 'high';
      } else if (
        log.action.includes('update') ||
        log.action.includes('login')
      ) {
        severity = 'medium';
      }

      return {
        id: log.id,
        timestamp: log.timestamp.toISOString(),
        userId: log.userId,
        userName: userActor
          ? `${userActor.firstName} ${userActor.lastName}`
          : 'Unknown User',
        userEmail: userActor ? userActor.email : 'Unknown Email',
        action: log.action,
        description: log.description,
        resource: log.resource || null,
        resourceId: log.resourceId || null,
        userAgent: log.userAgent || null,
        status: log.status,
        metadata: log.metadata,
        severity: severity,
        location: 'Remote/N/A', // Placeholder for GeoIP lookup
        sessionId: 'N/A', // Placeholder for session tracking
      } as AuditLogPayload;
    });

    return auditLogs;
  }

  /**
   * Retrieves activity logs for a specific user.
   * @param userId The ID of the user.
   * @returns An array of activity log entries.
   */
  async getActivityLogs(userId: string): Promise<ActivityLogPayload[]> {
    // Verify user exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException(`user with id ${userId} not found`);
    }

    // Fetch activity logs
    const activityLogs = await this.prisma.recentActivity.findMany({
      where: { userId },
      orderBy: { timestamp: 'desc' },
    });

    return activityLogs as ActivityLogPayload[];
  }

  /**
   * Retrieves a comprehensive detail and context view for a single Audit Log ID.
   * This aggregates the main log, related logs, user activity, security analysis, and system context.
   * @param logId The ID of the primary audit log to detail.
   * @returns A detailed, aggregated log context object.
   */
  async getAuditLogDetailContext(
    logId: string,
  ): Promise<AuditLogDetailContext> {
    // Fetch the primary log
    const primaryLog = await this.prisma.auditLog.findUnique({
      where: { id: logId },
    });

    if (!primaryLog) {
      throw new NotFoundException(`Audit Log with id ${logId} not found`);
    }

    // Ensure userId is not null before proceeding
    if (!primaryLog.userId) {
      throw new NotFoundException(`No userId associated with log ${logId}`);
    }

    // Fetch related data concurrently for performance
    const [user, totalLogins, failedLogins, alluserActivity] =
      await Promise.all([
        this.prisma.user.findUnique({
          where: { id: primaryLog.userId },
          select: {
            firstName: true,
            lastName: true,
            email: true,
            createdAt: true,
            status: true,
          },
        }),
        this.prisma.auditLog.count({
          where: { userId: primaryLog.userId, action: 'login' },
        }),
        this.prisma.auditLog.count({
          where: {
            userId: primaryLog.userId,
            action: 'login',
            status: 'failed',
          },
        }),
        this.prisma.recentActivity.findMany({
          where: { userId: primaryLog.userId },
          orderBy: { timestamp: 'desc' },
          take: 5,
        }),
      ]);

    // Safety check for user
    if (!user) {
      throw new NotFoundException(
        `user member associated with log ${logId} not found`,
      );
    }

    // Simple Heuristic for Severity
    let severity: 'low' | 'medium' | 'high' = 'low';
    if (
      primaryLog.status === 'failed' ||
      primaryLog.action.includes('permission') ||
      primaryLog.action.includes('delete') ||
      primaryLog.action.includes('SECURITY')
    ) {
      severity = 'high';
    } else if (
      primaryLog.action.includes('update') ||
      primaryLog.action.includes('login')
    ) {
      severity = 'medium';
    }

    // Core Audit Log Structure
    const auditLog = {
      id: primaryLog.id,
      timestamp: primaryLog.timestamp.toISOString(),
      userId: primaryLog.userId,
      userName: `${user.firstName} ${user.lastName}`,
      userEmail: user.email,
      action: primaryLog.action,
      description: primaryLog.description,
      resource: primaryLog.resource || 'N/A',
      resourceId: primaryLog.resourceId || 'N/A',
      userAgent: primaryLog.userAgent || 'N/A',
      status: primaryLog.status,
      severity: severity,
      location: 'Head Office, Accra', // Placeholder
      sessionId: 'sess-001', // Placeholder
      metadata: primaryLog.metadata || {},
    };

    // Related Logs (Logs for the same user, +/- 1 hour from the primary log)
    const oneHour = 60 * 60 * 1000;
    const relatedLogsRaw = await this.prisma.auditLog.findMany({
      where: {
        userId: primaryLog.userId,
        id: { not: primaryLog.id },
        timestamp: {
          gte: new Date(primaryLog.timestamp.getTime() - oneHour),
          lte: new Date(primaryLog.timestamp.getTime() + oneHour),
        },
      },
      orderBy: { timestamp: 'asc' },
      take: 5,
    });

    const relatedLogs = relatedLogsRaw.map((log) => ({
      id: log.id,
      timestamp: log.timestamp.toISOString(),
      action: log.action,
      description: log.description,
      status: log.status,
      severity: log.status === 'failed' ? 'high' : 'medium',
    }));

    // User Activity Summary
    const lastLoginLog = await this.prisma.auditLog.findFirst({
      where: {
        userId: primaryLog.userId,
        action: 'login',
        status: 'success',
      },
      orderBy: { timestamp: 'desc' },
    });

    const userActivity = {
      totalLogins: totalLogins,
      lastLogin: lastLoginLog?.timestamp.toISOString() || 'N/A',
      averageSessionDuration: '4h 23m', // Placeholder
      failedLoginAttempts: failedLogins,
      accountLockouts: 0, // Placeholder
      permissionsChanged: 3, // Placeholder
      recentActions: alluserActivity.map((activity) => ({
        action: activity.type,
        timestamp: activity.timestamp.toISOString(),
        description: activity.description.substring(0, 50) + '...',
      })),
    };

    // Security Analysis
    const riskScore = failedLogins * 5 + (severity === 'high' ? 10 : 0);
    const securityAnalysis = {
      riskScore: riskScore,
      riskLevel: riskScore > 20 ? 'high' : riskScore > 10 ? 'medium' : 'low',
      anomalies: primaryLog.action.includes('delete')
        ? ['high_privilege_action']
        : [],
      recommendations: [
        'Continue monitoring user activity',
        'Regular security training recommended',
      ],
    };

    // System Context
    const systemContext = {
      serverVersion: 'v2.1.4',
      environment: process.env.NODE_ENV || 'development',
      region: 'us-east-1',
      deploymentId: 'deploy-2024-12-19-001',
      buildNumber: '1234',
    };

    // Final Payload
    return {
      auditLog,
      relatedLogs,
      userActivity,
      securityAnalysis,
      systemContext,
    } as AuditLogDetailContext;
  }
}
