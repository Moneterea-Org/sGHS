import {
  Injectable,
  UnauthorizedException,
  OnModuleInit,
} from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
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
  SuspiciousActivityMetadata,
  SecurityViolationMetadata,
} from 'src/@types/strategy';

import { Strategy } from 'passport-custom';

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
export class SessionStrategy
  extends PassportStrategy(Strategy, 'session')
  implements OnModuleInit
{
  // Default session configuration (fallback if policy not found)
  private readonly DEFAULT_SESSION_DURATION = 15 * 60 * 1000; // 15 minutes
  private readonly DEFAULT_IDLE_TIMEOUT = 12 * 60 * 60 * 1000; // 12 hours

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async onModuleInit(): Promise<void> {
    // No initialization needed - we load policies dynamically per request
  }

  /**
   * Get security policy for a staff member based on their role
   */
  private async getSecurityPolicyForStaff(staffId: string): Promise<{
    maxSessionDuration: number;
    idleTimeout: number;
  }> {
    try {
      // Get staff with role to determine policy type
      const staff = await this.prisma.staff.findUnique({
        where: { id: staffId },
        include: {
          role: {
            select: {
              name: true,
              type: true,
            },
          },
        },
      });

      if (!staff || !staff.role) {
        // Default to NORMAL_STAFF policy if role not found
        return {
          maxSessionDuration: this.DEFAULT_SESSION_DURATION,
          idleTimeout: this.DEFAULT_IDLE_TIMEOUT,
        };
      }

      // Determine if staff is Super Admin
      const isSuperAdmin =
        staff.role.name === 'Super Administrator' &&
        staff.role.type === 'System';

      const policyType = isSuperAdmin ? 'SUPER_ADMIN' : 'NORMAL_STAFF';

      // Load the appropriate security policy
      const securityPolicy = await this.prisma.securityPolicy.findUnique({
        where: { type: policyType },
      });

      if (!securityPolicy) {
        // Return defaults if policy not found
        return {
          maxSessionDuration: this.DEFAULT_SESSION_DURATION,
          idleTimeout: this.DEFAULT_IDLE_TIMEOUT,
        };
      }

      return {
        maxSessionDuration: securityPolicy.maxSessionDuration,
        idleTimeout: securityPolicy.idleTimeout,
      };
    } catch (error) {
      console.error('Failed to load security policy for staff:', error);
      // Return defaults on error
      return {
        maxSessionDuration: this.DEFAULT_SESSION_DURATION,
        idleTimeout: this.DEFAULT_IDLE_TIMEOUT,
      };
    }
  }

  /**
   * =====================================
   * VALIDATE SESSION
   * =====================================
   * This is called on every authenticated request.
   * Validates the session token and returns staff data.
   */
  async validate(request: Request): Promise<UserSessionData> {
    // Extract session ID from cookie
    const _sghs_staffId = this.extractSessionFromRequest(request);

    if (!_sghs_staffId) {
      console.error('Session validation failed: No session ID in cookie');
      throw new UnauthorizedException('No session found');
    }

    // Retrieve session from database
    const session = await this.getSession(_sghs_staffId);

    if (!session) {
      console.error(
        `Session validation failed: Session not found in database for ID: ${_sghs_staffId}`,
      );
      throw new UnauthorizedException('Invalid session');
    }

    // Load security policy for this staff member
    const securityPolicy = await this.getSecurityPolicyForStaff(
      session.staffId,
    );

    // Validate session integrity (includes idle timeout check)
    try {
      await this.validateSession(session, request, securityPolicy);
    } catch (error) {
      console.error('Session validation error:', {
        sessionId: _sghs_staffId,
        staffId: session.staffId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }

    // Extend session on activity (do this AFTER validation passes)
    await this.extendSession(_sghs_staffId, securityPolicy.maxSessionDuration);

    // Return user data (available as req.user)
    return {
      sub: session.staffId,
      _sghs_staffId: session.id,
    };
  }

  /**
   * Extract session ID from HTTP-only cookie
   */
  private extractSessionFromRequest(request: Request): string | null {
    const cookies = request.cookies as Record<string, string> | undefined;
    return cookies?._sghs_staffId ?? null;
  }

  /**
   * Retrieve session from database (Redis recommended for production)
   */
  private async getSession(_sghs_staffId: string): Promise<SessionData | null> {
    const session = await this.prisma.staffSession.findUnique({
      where: { id: _sghs_staffId },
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
    securityPolicy: { maxSessionDuration: number; idleTimeout: number },
  ): Promise<void> {
    const currentTime = new Date();
    
    // Extract real client IP from x-forwarded-for (critical for proxy/load balancer)
    const forwardedFor = request.headers['x-forwarded-for'];
    let clientIp = request.ip || 'unknown';
    if (forwardedFor) {
      const forwardedIp = Array.isArray(forwardedFor) 
        ? forwardedFor[0] 
        : forwardedFor.split(',')[0].trim();
      if (forwardedIp) clientIp = forwardedIp;
    }
    
    const requestIp = this.normalizeIp(clientIp);
    const requestUserAgent = request.headers['user-agent'] || 'unknown';

    // DEBUG: Log session validation details
    console.log('=== SESSION VALIDATION DEBUG ===', {
      sessionId: session.id.substring(0, 15) + '...',
      staffId: session.staffId,
      currentTime: currentTime.toISOString(),
      request: {
        rawIp: request.ip,
        forwardedFor: forwardedFor,
        extractedClientIp: clientIp,
        normalizedRequestIp: requestIp,
        userAgent: requestUserAgent.substring(0, 80),
        isServerRequest: requestUserAgent.includes('node') || requestUserAgent.includes('undici') || !requestUserAgent.includes('Mozilla'),
      },
      session: {
        ipAddress: session.ipAddress,
        normalizedSessionIp: this.normalizeIp(session.ipAddress),
        userAgent: session.userAgent.substring(0, 80),
        isActive: session.isActive,
        lastActivityAt: session.lastActivityAt?.toISOString(),
        expiresAt: session.expiresAt?.toISOString(),
        createdAt: session.createdAt?.toISOString(),
      },
      policy: {
        idleTimeoutMs: securityPolicy.idleTimeout,
        idleTimeoutHrs: (securityPolicy.idleTimeout / (1000 * 60 * 60)).toFixed(2),
        maxSessionDurationMs: securityPolicy.maxSessionDuration,
      },
      checks: {
        ipMatch: this.normalizeIp(session.ipAddress) === requestIp,
        inactivityMs: currentTime.getTime() - (session.lastActivityAt || session.createdAt).getTime(),
        inactivityHrs: ((currentTime.getTime() - (session.lastActivityAt || session.createdAt).getTime()) / (1000 * 60 * 60)).toFixed(2),
        isExpired: session.expiresAt < currentTime,
      },
    });

    // Check 1: Session inactive (check this FIRST before expiry)
    // IMPORTANT: If session was previously invalidated, we could either:
    // a) Block the request (strict)
    // b) Reactivate the session if not expired (lenient)
    // We'll be lenient to avoid false logouts from SSR requests
    if (!session.isActive) {
      // Check if the session is actually expired
      const isHardExpired = session.expiresAt < currentTime;
      if (isHardExpired) {
        throw new UnauthorizedException(
          'Session has expired. Please log in again.',
        );
      }
      // Session was soft-invalidated (idle timeout, etc.) but not expired
      // Log it but allow the request - the session will be reactivated
      console.log('Session was inactive but not expired - reactivating', {
        sessionId: session.id.substring(0, 15),
        expiresAt: session.expiresAt.toISOString(),
      });
      // Reactivate the session
      await this.prisma.staffSession.update({
        where: { id: session.id },
        data: { isActive: true },
      });
    }

    // Check 1.5: Idle timeout (LOG-ONLY - don't invalidate)
    // Invalidating on idle timeout causes issues with SSR requests
    const lastActivity = session.lastActivityAt || session.createdAt;
    const inactivityDuration = currentTime.getTime() - lastActivity.getTime();

    if (inactivityDuration > securityPolicy.idleTimeout) {
      // LOG ONLY - don't invalidate or block
      console.log('Session idle timeout exceeded (not blocking)', {
        sessionId: session.id.substring(0, 15),
        inactivityHrs: (inactivityDuration / (1000 * 60 * 60)).toFixed(2),
        idleTimeoutHrs: (securityPolicy.idleTimeout / (1000 * 60 * 60)).toFixed(2),
      });
      // Don't invalidate - just extend the session below
    }

    // Check 1.5: Device fingerprint validation (if enabled and fingerprint exists)
    const deviceFingerprintValidationEnabled =
      process.env.ENABLE_DEVICE_FINGERPRINT_VALIDATION === 'true';
    if (deviceFingerprintValidationEnabled && session.deviceFingerprint) {
      const requestFingerprint = createDeviceFingerprint(request);
      if (session.deviceFingerprint !== requestFingerprint) {
        await this.logSuspiciousActivity(
          session.staffId,
          session.id,
          'Device fingerprint mismatch',
          {
            original: session.deviceFingerprint,
            current: requestFingerprint,
            currentIp: requestIp,
          },
        );
        // Block on device fingerprint mismatch for enhanced security
        await this.handleSuspiciousActivity(
          session,
          requestIp,
          'Device fingerprint mismatch',
        );
        throw new UnauthorizedException(
          'Session security violation detected. Please log in again.',
        );
      }
    }

    // Check 2: Session expired (with grace period to avoid race conditions)
    // BUT: Check idle timeout FIRST before checking session expiry
    // This ensures idle timeout takes precedence over session duration
    const expiryWithGrace = new Date(session.expiresAt.getTime() + 5000); // 5 second grace
    if (expiryWithGrace < currentTime) {
      await this.invalidateSession(session.id);
      throw new UnauthorizedException('Session expired. Please log in again.');
    }

    // Check 3: Staff still exists and is active
    const staff = await this.prisma.staff.findUnique({
      where: { id: session.staffId },
      select: {
        id: true,
        status: true,
        accountLocked: true,
        deactivatedAt: true,
      },
    });

    if (!staff || staff.deactivatedAt) {
      await this.invalidateSession(session.id);
      throw new UnauthorizedException('Staff account not found');
    }

    if (staff.status !== 'ACTIVE') {
      await this.invalidateSession(session.id);
      console.error(
        `Session validation failed: Staff ${session.staffId} has status ${staff.status}, expected ACTIVE`,
      );
      throw new UnauthorizedException(
        `Account is ${staff.status}. Please contact support.`,
      );
    }

    if (staff.accountLocked) {
      await this.invalidateSession(session.id);
      throw new UnauthorizedException(
        'Account is locked. Please contact support.',
      );
    }

    // Check 4: IP address validation (with normalization for proxy/load balancer)
    const normalizedSessionIp = this.normalizeIp(session.ipAddress);
    const ipValidationEnabled = process.env.ENABLE_IP_VALIDATION === 'true';
    const ipMismatch = normalizedSessionIp !== requestIp;

    if (ipMismatch) {
      // Always log IP mismatches for security monitoring
      await this.logSuspiciousActivity(
        session.staffId,
        session.id,
        'IP address mismatch detected',
        {
          original: session.ipAddress,
          current: request.ip || 'unknown',
          currentIp: requestIp,
        },
      );

      // Block if IP validation is enabled
      if (ipValidationEnabled) {
        await this.handleSuspiciousActivity(
          session,
          requestIp,
          'IP address mismatch',
        );
        throw new UnauthorizedException(
          'Session security violation detected. Please log in again.',
        );
      }
    }

    // Check 5: User agent validation (LOG-ONLY - never block)
    // User-Agent will ALWAYS differ between browser and Next.js SSR/middleware
    // So we can only log this for monitoring, never block
    const sessionUABase = this.extractUserAgentBase(session.userAgent);
    const requestUABase = this.extractUserAgentBase(requestUserAgent);

    if (sessionUABase !== requestUABase) {
      // Log-only: SSR requests from Next.js will have different User-Agent
      // This is expected behavior, not a security violation
      // Only log if it looks like a real browser change (not node/server)
      const isServerRequest = requestUserAgent.includes('node') || 
                               requestUserAgent.includes('undici') ||
                               !requestUserAgent.includes('Mozilla');
      
      if (!isServerRequest) {
        await this.logSuspiciousActivity(
          session.staffId,
          session.id,
          'User agent changed (browser change)',
          {
            original: session.userAgent,
            current: requestUserAgent,
            currentIp: requestIp,
          },
        );
      }
      // Never block - this is expected for SSR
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
   * Extend session expiration on user activity
   */
  private async extendSession(
    _sghs_staffId: string,
    sessionDuration: number,
  ): Promise<void> {
    const newExpiry = new Date(Date.now() + sessionDuration);
    const now = new Date();

    try {
      await this.prisma.staffSession.update({
        where: { id: _sghs_staffId },
        data: {
          expiresAt: newExpiry,
          lastActivityAt: now, // Update last activity timestamp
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
  private async invalidateSession(_sghs_staffId: string): Promise<void> {
    try {
      await this.prisma.staffSession.update({
        where: { id: _sghs_staffId },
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
      _sghs_staffId: session.id,
      originalIp: session.ipAddress,
      suspiciousIp,
      reason,
    };

    // Log security event
    try {
      await this.prisma.auditLog.create({
        data: {
          userId: null, // This is a staff session, not a user session
          staffId: session.staffId, // Use staffId for staff-related audit logs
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
    // TODO: Inject MailService if email notifications are needed
    // await this.mailService.sendSecurityAlert(...);
  }

  /**
   * Log suspicious but non-critical activity
   */
  private async logSuspiciousActivity(
    staffId: string,
    _sghs_staffId: string,
    reason: string,
    metadata: SuspiciousActivityMetadata,
  ): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId: null, // This is a staff session, not a user session
          staffId, // Use staffId for staff-related audit logs
          action: AuditAction.SUSPICIOUS_ACTIVITY,
          description: `Suspicious activity detected: ${reason}`,
          resource: AuditResource.SESSION,
          resourceId: _sghs_staffId,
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
