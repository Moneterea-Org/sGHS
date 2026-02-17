import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-custom';
import { PrismaService } from 'src/prisma/prisma.service';
import { Request } from 'express';
import * as crypto from 'crypto';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import {
  AuditSeverity,
  AuditStatus,
} from 'src/auditlogs/constants/audit-severity';
import {
  UserSessionData,
  SessionData,
  SecurityViolationMetadata,
  SuspiciousActivityMetadata,
} from 'src/@types/strategy';

/**
 * =====================================
 * SESSION-BASED AUTHENTICATION STRATEGY
 * =====================================
 * This is a non-JWT strategy with secure, server-side sessions using opaque tokens.
 * Benefits:
 * - Instant revocation capability
 * - Smaller cookie size
 * - Better audit trail
 * - No token signature vulnerabilities
 */

@Injectable()
export class SessionStrategy extends PassportStrategy(Strategy, 'session') {
  // Session configuration
  private readonly SESSION_DURATION = 15 * 60 * 1000; // 15 minutes
  private readonly ABSOLUTE_TIMEOUT = 12 * 60 * 60 * 1000; // 12 hours max

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  /**
   * =====================================
   * VALIDATE SESSION
   * =====================================
   * This is called on every authenticated request.
   * Validates the session token and returns user data.
   */
  async validate(request: Request): Promise<UserSessionData> {
    // Extract session ID from cookie
    const _sghs_userId = this.extractSessionFromRequest(request);

    if (!_sghs_userId) {
      throw new UnauthorizedException('No session found');
    }

    // Retrieve session from database
    const session = await this.getSession(_sghs_userId);

    if (!session) {
      throw new UnauthorizedException('Invalid session');
    }

    // Validate session integrity
    await this.validateSession(session, request);

    // Extend session on activity (do this AFTER validation passes)
    await this.extendSession(_sghs_userId);

    // Return user data (available as req.user)
    return {
      sub: session.userId,
      _sghs_userId: session.id,
    };
  }

  /**
   * Extract session ID from HTTP-only cookie
   */
  private extractSessionFromRequest(request: Request): string | null {
    const cookies = request.cookies as Record<string, string> | undefined;
    return cookies?._sghs_userId ?? null;
  }

  /**
   * Retrieve session from database (Redis recommended for production)
   */
  private async getSession(_sghs_userId: string): Promise<SessionData | null> {
    const session = await this.prisma.session.findUnique({
      where: { id: _sghs_userId },
    });

    if (!session) return null;

    return {
      ...session,
      deviceFingerprint: session.deviceFingerprint ?? undefined,
    };
  }

  /**
   * =====================================
   * SESSION VALIDATION CHECKS
   * =====================================
   */
  private async validateSession(
    session: SessionData,
    request: Request,
  ): Promise<void> {
    const currentTime = new Date();
    const requestIp = this.normalizeIp(request.ip || 'unknown');
    const requestUserAgent = request.headers['user-agent'] || 'unknown';

    // Check 1: Session inactive (check this FIRST before expiry)
    if (!session.isActive) {
      throw new UnauthorizedException('Session has been terminated');
    }

    // Check 2: Session expired (with grace period to avoid race conditions)
    const expiryWithGrace = new Date(session.expiresAt.getTime() + 5000); // 5 second grace
    if (expiryWithGrace < currentTime) {
      await this.invalidateSession(session.id);
      throw new UnauthorizedException('Session expired');
    }

    // Check 3: User still exists and is active
    const user = await this.prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        status: true,
        accountLocked: true,
        deactivatedAt: true,
      },
    });

    if (!user || user.deactivatedAt) {
      await this.invalidateSession(session.id);
      throw new UnauthorizedException('User account not found');
    }

    if (user.status !== 'ACTIVE') {
      await this.invalidateSession(session.id);
      throw new UnauthorizedException(
        'Account is inactive. Please contact support.',
      );
    }

    if (user.accountLocked) {
      await this.invalidateSession(session.id);
      throw new UnauthorizedException(
        'Account is temporarily locked. Please contact support.',
      );
    }

    // Check 4: IP address validation (with normalization for proxy/load balancer)
    // DISABLED by default - enable only if you control the network
    const normalizedSessionIp = this.normalizeIp(session.ipAddress);
    if (
      process.env.ENABLE_IP_VALIDATION === 'true' &&
      normalizedSessionIp !== requestIp
    ) {
      await this.handleSuspiciousActivity(
        session,
        requestIp,
        'IP address mismatch',
      );
      throw new UnauthorizedException(
        'Session security violation detected. Please log in again.',
      );
    }

    // Check 5: Device fingerprint validation
    if (session.deviceFingerprint) {
      const requestFingerprint = this.createDeviceFingerprint(request);
      if (session.deviceFingerprint !== requestFingerprint) {
        // Log suspicious activity but don't block (could be browser update)
        await this.logSuspiciousActivity(
          session.userId,
          session.id,
          'Device fingerprint mismatch',
          {
            original: session.deviceFingerprint,
            current: requestFingerprint,
            currentIp: requestIp,
          },
        );
      }
    }

    // Check 6: User agent validation (relaxed - only major changes)
    // Don't block on minor version changes
    const sessionUABase = this.extractUserAgentBase(session.userAgent);
    const requestUABase = this.extractUserAgentBase(requestUserAgent);

    if (sessionUABase !== requestUABase) {
      // Log but don't block - could be browser update
      await this.logSuspiciousActivity(
        session.userId,
        session.id,
        'User agent changed significantly',
        {
          original: session.userAgent,
          current: requestUserAgent,
          currentIp: requestIp,
        },
      );
    }

    // Check 7: Absolute timeout (force re-authentication after max duration)
    const sessionCreatedAge =
      currentTime.getTime() - session.createdAt.getTime();
    if (sessionCreatedAge > this.ABSOLUTE_TIMEOUT) {
      await this.invalidateSession(session.id);
      throw new UnauthorizedException(
        'Session expired. Please log in again for security.',
      );
    }
  }

  /**
   * Normalize IP address to handle proxies and load balancers
   */
  private normalizeIp(ip: string): string {
    // Handle IPv6 localhost
    if (ip === '::1' || ip === '::ffff:127.0.0.1') {
      return '127.0.0.1';
    }
    // Remove IPv6 prefix if present
    if (ip.startsWith('::ffff:')) {
      return ip.substring(7);
    }
    return ip;
  }

  /**
   * Extract base user agent (browser and major version)
   */
  private extractUserAgentBase(userAgent: string): string {
    // Extract browser name and major version only
    const match = userAgent.match(/(Chrome|Firefox|Safari|Edge|Opera)\/(\d+)/);
    return match ? `${match[1]}/${match[2]}` : userAgent.substring(0, 50);
  }

  /**
   * Create device fingerprint from request headers
   */
  private createDeviceFingerprint(request: Request): string {
    const components = [
      request.headers['user-agent'],
      request.headers['accept-language'],
      request.headers['accept-encoding'],
    ]
      .filter(Boolean)
      .join('|');
    return crypto.createHash('sha256').update(components).digest('hex');
  }

  /**
   * Extend session expiration on user activity
   */
  private async extendSession(_sghs_userId: string): Promise<void> {
    const newExpiry = new Date(Date.now() + this.SESSION_DURATION);
    const now = new Date();

    try {
      await this.prisma.session.update({
        where: { id: _sghs_userId },
        data: {
          expiresAt: newExpiry,
          lastActivityAt: now,
        },
      });
    } catch (error) {
      // Log but don't throw - session extension failure shouldn't break the request
      console.error('Failed to extend session:', error);
    }
  }

  /**
   * Invalidate a session (logout, security violation, etc.)
   */
  private async invalidateSession(_sghs_userId: string): Promise<void> {
    try {
      await this.prisma.session.update({
        where: { id: _sghs_userId },
        data: { isActive: false },
      });
    } catch (error) {
      console.error('Failed to invalidate session:', error);
    }
  }

  /**
   * Handle suspicious activity (potential session hijacking)
   */
  private async handleSuspiciousActivity(
    session: SessionData,
    suspiciousIp: string,
    reason: string,
  ): Promise<void> {
    // Invalidate the session immediately
    await this.invalidateSession(session.id);

    const metadata: SecurityViolationMetadata = {
      _sghs_userId: session.id,
      originalIp: session.ipAddress,
      suspiciousIp,
      reason,
    };

    // Log security event
    try {
      await this.prisma.auditLog.create({
        data: {
          userId: session.userId,
          action: AuditAction.SECURITY_VIOLATION,
          description: `Session security violation: ${reason}`,
          resource: AuditResource.SESSION,
          resourceId: session.id,
          ipAddress: suspiciousIp,
          status: AuditStatus.FAILED,
          severity: AuditSeverity.HIGH,
          metadata: { ...metadata },
        },
      });
    } catch (error) {
      console.error('Failed to log security violation:', error);
    }

    // Notify user via email about suspicious activity
    // await this.mailService.sendSecurityAlertEmail(session.userId);
  }

  /**
   * Log suspicious but non-critical activity
   */
  private async logSuspiciousActivity(
    userId: string,
    _sghs_userId: string,
    reason: string,
    metadata: SuspiciousActivityMetadata,
  ): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId,
          action: AuditAction.SUSPICIOUS_ACTIVITY,
          description: `Suspicious activity detected: ${reason}`,
          resource: AuditResource.SESSION,
          resourceId: _sghs_userId,
          ipAddress: metadata.currentIp || 'unknown',
          status: AuditStatus.SUCCESS,
          severity: AuditSeverity.MEDIUM,
          metadata: { ...metadata },
        },
      });
    } catch (error) {
      console.error('Failed to log suspicious activity:', error);
    }
  }
}

/**
 * =====================================
 * GENERATE CRYPTOGRAPHICALLY SECURE SESSION ID
 * =====================================
 * Use this instead of UUID for session IDs
 */
export function generateSecureSessionId(): string {
  // 32 bytes = 256 bits of entropy (OWASP recommended minimum)
  return crypto.randomBytes(32).toString('base64url');
}

/**
 * =====================================
 * DEVICE FINGERPRINTING
 * =====================================
 * Create a device fingerprint from request headers
 */
export function createDeviceFingerprint(request: Request): string {
  const components = [
    request.headers['user-agent'],
    request.headers['accept-language'],
    request.headers['accept-encoding'],
    // Add more headers as needed, but be careful with privacy
  ]
    .filter(Boolean)
    .join('|');

  return crypto.createHash('sha256').update(components).digest('hex');
}
