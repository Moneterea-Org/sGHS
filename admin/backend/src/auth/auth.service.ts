import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  InternalServerErrorException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { MailService } from '../mail/mail.service';
import { StaffMapper } from 'src/staff/staff.mapper';

import { AuditLogger } from '../sucurity-guards/helpers/audit-logger.helper';
import { Request, Response } from 'express';
import { CreateStaffDto, StaffResponseDto } from 'src/staff/dto/staff.dto';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { LoginAttempt } from 'src/@types/auth';
import * as geoip from 'geoip-lite';
import {
  AuditAction,
  recentActions,
} from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { MFAService } from 'src/mfaservice/mfaservice.service';
import { StaffWithRole } from 'src/@types/staff';
import {
  LoginResponse,
  LoginSuccessResponse,
  MfaSessionData,
  SessionMetadata,
  StaffPermission,
  StaffRole,
} from './dto';
import { SecurityPolicy } from '@prisma/client';

@Injectable()
export class AuthService {
  private readonly COOKIE_MAX_AGE = 12 * 60 * 60 * 1000; // 12 hours

  // Policy cache to avoid repeated database queries
  private policyCache = new Map<
    string,
    { policy: SecurityPolicy | null; timestamp: number }
  >();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache

  // Default fallback values (used if policy not found)
  private readonly DEFAULT_MAX_FAILED_ATTEMPTS = 5;
  private readonly DEFAULT_SUPER_ADMIN_MAX_FAILED_ATTEMPTS = 3;
  private readonly DEFAULT_LOCKOUT_DURATION_MINUTES = 30;
  private readonly DEFAULT_PASSWORD_EXPIRY_DAYS = 90;
  private readonly DEFAULT_MAX_SESSIONS_PER_USER = 5;

  // MFA rate limiting
  private readonly MAX_MFA_ATTEMPTS = 5;
  private readonly MFA_ATTEMPT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
  private mfaAttempts = new Map<
    string,
    { attempts: number; firstAttempt: Date; locked: boolean }
  >();

  // Consistent error messages (prevent information leakage)
  private readonly ERROR_MESSAGES = {
    INVALID_CREDENTIALS: 'Invalid credentials',
    ACCOUNT_LOCKED: 'Account is temporarily locked. Please try again later.',
    ACCOUNT_INACTIVE: 'Account is inactive. Please contact support.',
    PASSWORD_EXPIRED:
      'Your password has expired. Please contact support to reset it.',
    MFA_REQUIRED:
      'Multi-Factor Authentication is required. Please contact support to set up MFA.',
    MFA_INVALID: 'Invalid authentication code. Please try again.',
    MFA_SESSION_EXPIRED: 'Authentication session expired. Please log in again.',
    MFA_TOO_MANY_ATTEMPTS:
      'Too many failed authentication attempts. Please try again later.',
    BUSINESS_HOURS_RESTRICTED:
      'Access is restricted to business hours. Please try again during business hours.',
    SUSPICIOUS_ACTIVITY:
      'Suspicious activity detected. Please try again later or contact support.',
  } as const;

  // In-memory session tracking (consider Redis for production)
  private activeSessions = new Map<
    string,
    {
      staffId: string;
      sessionId: string;
      loginAt: Date;
      lastActivity: Date;
      ipAddress: string;
      userAgent: string;
      isSuperAdmin: boolean;
    }
  >();

  // Track login attempts per IP
  private loginAttempts = new Map<string, LoginAttempt[]>();

  // Track MFA attempts per session token
  private mfaSessionAttempts = new Map<
    string,
    { attempts: number; firstAttempt: Date }
  >();

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly auditLogsService: AuditLogsService,
    private readonly mfaService: MFAService,
  ) {
    // Cleanup expired sessions every 5 minutes
    setInterval(
      () => {
        void this.cleanupExpiredSessions();
      },
      5 * 60 * 1000,
    );

    // Clear policy cache periodically
    setInterval(
      () => {
        this.clearExpiredPolicyCache();
      },
      5 * 60 * 1000,
    );
  }

  /**
   * User enters email, gets signup link.
   */
  async initiateNewStaff(
    email: string,
    roleId: string,
    createdBy: string,
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    // Check if email already exists
    const existingStaff = await this.prisma.staff.findUnique({
      where: { email },
    });

    if (existingStaff && existingStaff.status === 'ACTIVE') {
      throw new BadRequestException('Email already registered. Please login.');
    }

    // Check if the provided roleId exists and is active
    const role = await this.prisma.role.findUnique({
      where: { id: roleId, status: 'Active' },
    });
    if (!role) {
      throw new BadRequestException(
        `Role with ID ${roleId} not found or inactive.`,
      );
    }

    // Invalidate any existing tokens for this email
    await this.prisma.newStaffToken.deleteMany({
      where: { email },
    });

    const verificationToken = crypto.randomBytes(32).toString('hex');
    const tokenExpiry = new Date();
    tokenExpiry.setHours(tokenExpiry.getHours() + 24);

    // Note: NewStaffToken.createdBy is just a string field (no FK constraint),
    // so 'SYSTEM' is acceptable here during bootstrap
    const newStaffToken = await this.prisma.newStaffToken.create({
      data: {
        email,
        roleId,
        purpose: 'new_staff_signup',
        token: verificationToken,
        createdBy: createdBy,
        expiresAt: tokenExpiry,
      },
    });

    if (!newStaffToken) {
      throw new InternalServerErrorException(
        'Failed to create new staff token',
      );
    }

    // Create audit log for initiation
    // During bootstrap, createdBy might be 'SYSTEM' which doesn't exist as a Staff record
    // Check if createdBy is a valid staff ID, otherwise use undefined
    let auditStaffId: string | undefined = undefined;
    if (createdBy && createdBy !== 'SYSTEM') {
      // Verify the staff exists before using it
      const staffExists = await this.prisma.staff.findUnique({
        where: { id: createdBy },
        select: { id: true },
      });
      if (staffExists) {
        auditStaffId = createdBy;
      }
    }

    try {
      await this.auditLogsService.createAuditLog({
        staffId: auditStaffId,
        action: AuditAction.STAFF_INITIATE,
        description: `Initiated staff signup for ${email} with role: ${role.name}.`,
        resource: AuditResource.STAFF,
        resourceId: email,
        ipAddress: ipAddress,
        userAgent: userAgent,
        status: AuditStatus.SUCCESS,
      });
    } catch (error) {
      console.error('Audit log creation failed:', error);
      // Don't throw - audit logging failure shouldn't block staff initiation
    }

    try {
      await this.mailService.sendSignupEmail(email, verificationToken);
    } catch (error) {
      console.error('Email sending failed:', error);
      // Don't throw - email sending failure shouldn't block staff initiation
      // The admin can resend the email later or verify the domain in Resend
      if (error instanceof Error) {
        console.warn(
          `⚠️  Email not sent: ${error.message}. Staff token created but email not sent.`,
        );
      }
    }
    return {
      message: 'Signup link sent to your email',
      email,
    };
  }

  /**
   * Verify staff token from email link.
   * RBAC: Now returns roleId, not role string or permissions array.
   */
  async verifyStaffToken(token: string) {
    try {
      const newStaffToken = await this.prisma.newStaffToken.findFirst({
        where: {
          token,
        },
      });

      if (!newStaffToken) {
        throw new BadRequestException('Invalid or expired signup link');
      }

      if (newStaffToken.purpose !== 'new_staff_signup') {
        throw new BadRequestException('Invalid token purpose');
      }

      if (newStaffToken.isUsed) {
        throw new BadRequestException(
          'This invitation link has already been used. Please contact your administrator if you need a new invitation.',
        );
      }

      if (newStaffToken.expiresAt && newStaffToken.expiresAt < new Date()) {
        throw new BadRequestException(
          'This invitation link has expired. Please contact your administrator for a new invitation.',
        );
      }

      const role = await this.prisma.role.findUnique({
        where: { id: newStaffToken.roleId },
        select: { name: true, status: true },
      });

      if (!role) {
        throw new BadRequestException(
          'Role specified in token is no longer valid',
        );
      }

      if (role.status !== 'Active') {
        throw new BadRequestException(
          'Role specified in token is currently inactive',
        );
      }

      return {
        message: 'Email verification successful',
        email: newStaffToken.email,
        roleId: newStaffToken.roleId,
        roleName: role.name,
        token,
        createdBy: newStaffToken.createdBy,
        createdAt: newStaffToken.createdAt,
      };
    } catch (error: unknown) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      if (error instanceof Error && error.name === 'TokenExpiredError') {
        throw new BadRequestException('Token has expired');
      }
      if (error instanceof Error && error.name === 'JsonWebTokenError') {
        throw new BadRequestException('Invalid token signature');
      }
      throw new BadRequestException('Invalid or expired signup link');
    }
  }

  /**
   * Final staff creation endpoint.
   */
  async create(dto: CreateStaffDto, req: Request): Promise<StaffResponseDto> {
    // Verify token to get creation data
    const tokenPayload = (await this.verifyStaffToken(dto.token)) as {
      email: string;
      createdBy: string;
      roleId: string;
      createdAt: Date;
    };

    // Destructure all necessary fields from the token
    const { email, createdBy, roleId } = tokenPayload;

    // Check if the role is still valid
    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role) {
      throw new BadRequestException(
        'Role specified in token is no longer valid.',
      );
    }

    // Check if email user already exists
    const existingStaff = await this.prisma.staff.findUnique({
      where: { email },
    });

    if (existingStaff) {
      throw new BadRequestException('Email already exists');
    }

    // Determine if this is a Super Administrator (should be ACTIVE immediately)
    const isSuperAdmin =
      role.type === 'System' && role.name === 'Super Administrator';

    // Hash password
    const passwordHash = await bcrypt.hash(dto.password, 10);

    // Calculate password expiry (from security policy)
    // Use defaults if policy doesn't exist yet (will be created after staff is created)
    const policyType = isSuperAdmin ? 'SUPER_ADMIN' : 'NORMAL_STAFF';
    const passwordExpiryDays = await this.getPasswordExpiryDays(policyType);
    const passwordExpiryDate = new Date();
    passwordExpiryDate.setDate(
      passwordExpiryDate.getDate() + passwordExpiryDays,
    );

    // Extract IP and User Agent from request
    const ipAddress = req.ip || req.connection.remoteAddress || 'Unknown';
    const userAgent = req.headers['user-agent'] || 'Unknown';

    // Use a transaction to ensure atomic creation and log insertion
    // Increased timeout to 15 seconds to handle complex includes and operations
    const result = await this.prisma.$transaction(
      async (tx) => {
        const newStaff = await tx.staff.create({
          data: {
            // Basic Info
            firstName: dto.firstName,
            lastName: dto.lastName,
            middleName: dto.middleName || null,
            email: email, // Use email from token
            password: passwordHash,

            // Role from Token
            roleId: roleId,

            // Contact Info
            phone: dto.phone,
            address: dto.address,

            // Emergency Contact
            emergencyContactName: dto.emergencyContactName,
            emergencyContactRelationship: dto.emergencyContactRelationship,
            emergencyContactPhone: dto.emergencyContactPhone,

            // Employment Details
            employeeId: dto.employeeId,
            hireDate: dto.hireDate ? new Date(dto.hireDate) : undefined,
            contractType: dto.contractType,
            workLocation: dto.workLocation,

            // Profile
            profileImage: dto.profileImage || null,
            bio: dto.bio || null,

            // Security Info
            lastPasswordChange: new Date(),
            passwordExpiry: passwordExpiryDate,

            // Tracking
            createdBy: createdBy,
            // Super Administrators are immediately ACTIVE, others start as PENDING_APPROVAL
            status: isSuperAdmin ? 'ACTIVE' : 'PENDING_APPROVAL',
          },
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        });

        // Update the new staff token as used
        await tx.newStaffToken.updateMany({
          where: { email: email, token: dto.token },
          data: {
            isUsed: true,
            usedAt: new Date(),
            ipAddress: ipAddress,
          },
        });

        return {
          newStaff,
        };
      },
      {
        maxWait: 10000, // Maximum time to wait for a transaction slot (10 seconds)
        timeout: 15000, // Maximum time the transaction can run (15 seconds)
      },
    );

    // Ensure security policies exist (create if missing) - do this AFTER staff is created
    // so we can use the new staff's ID as the creator
    try {
      await this.ensureSecurityPoliciesExist(result.newStaff.id);
    } catch (error) {
      // Log but don't fail - policies will be created on next staff creation if needed
      console.error('Failed to create security policies:', error);
    }

    // AUDIT LOGGING - Move outside transaction to avoid timeout
    // This is safe because audit logs are non-critical and failures are handled
    try {
      await this.auditLogsService.createAuditLog({
        staffId: result.newStaff.id, // Use the newly created staff's ID (createdBy may no longer exist)
        action: AuditAction.STAFF_CREATE,
        description: `New staff member completed profile: ${email} with role ${role.name}.`,
        resource: AuditResource.STAFF,
        resourceId: result.newStaff.id,
        ipAddress: ipAddress,
        userAgent: userAgent,
        status: AuditStatus.SUCCESS,
        metadata: { invitedBy: createdBy }, // Track who originally sent the invite
      });
    } catch (error) {
      console.error('Audit log creation failed:', error);
    }

    return StaffMapper.toResponseDto(result.newStaff);
  }

  /**
   * Initiate the login process.
   * @param email
   * @param password
   * @param request
   * @return staff login response or MFA requirement
   */
  async initLogin(
    email: string,
    password: string,
    request: Request,
    response: Response,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    // 1. Check for suspicious activity BEFORE processing login (prevents email enumeration)
    // This checks previous failed attempts, not the current one
    await this.detectSuspiciousActivity(ipAddress, null);

    // 3. Find staff with role and permissions
    const staff = await this.prisma.staff.findFirst({
      where: {
        email,
        deactivatedAt: null,
      },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    // 4. Use generic error message regardless of whether staff exists (prevent enumeration)
    if (!staff) {
      // Track failed attempt (invalid email)
      this.trackLoginAttempt(ipAddress, false);
      throw new UnauthorizedException(this.ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    // 5. Determine if user is Super Admin
    const isSuperAdmin =
      staff.status === 'ACTIVE' &&
      staff.role?.type === 'System' &&
      staff.role?.name === 'Super Administrator';

    // 6. Check account status BEFORE password verification (prevent timing attacks)
    if (staff.status !== 'ACTIVE' && !isSuperAdmin) {
      throw new UnauthorizedException(this.ERROR_MESSAGES.ACCOUNT_INACTIVE);
    }

    // 7. Check account lockout BEFORE password verification
    if (staff.accountLocked) {
      const lockoutDurationMinutes = await this.getLockoutDurationMinutes(
        isSuperAdmin ? 'SUPER_ADMIN' : 'NORMAL_STAFF',
      );

      // Calculate lockout time (use lastLogin as fallback for lockout start)
      // TODO: Add lockedAt field to Staff model for accurate tracking
      const lockoutStartTime =
        staff.lastLogin?.getTime() ??
        Date.now() - lockoutDurationMinutes * 60 * 1000;
      const lockoutTime = new Date(
        lockoutStartTime + lockoutDurationMinutes * 60 * 1000,
      );

      if (new Date() < lockoutTime) {
        throw new UnauthorizedException(this.ERROR_MESSAGES.ACCOUNT_LOCKED);
      }

      // Lockout expired - automatically unlock the account
      await this.prisma.staff.update({
        where: { id: staff.id },
        data: {
          accountLocked: false,
          failedLoginAttempts: 0,
        },
      });
    }

    // 8. Check password expiry BEFORE password verification
    if (staff.passwordExpiry && new Date() > staff.passwordExpiry) {
      throw new UnauthorizedException(this.ERROR_MESSAGES.PASSWORD_EXPIRED);
    }

    // 9. Route to appropriate login handler (password verification happens inside)
    if (isSuperAdmin) {
      return this.superAdminLogin(
        staff,
        ipAddress,
        userAgent,
        password,
        request,
        response,
      );
    }

    return this.normalStaffLogin(
      staff,
      ipAddress,
      userAgent,
      password,
      request,
      response,
    );
  }

  private async normalStaffLogin(
    staff: StaffWithRole,
    ipAddress: string,
    userAgent: string,
    password: string,
    request: Request,
    response: Response,
  ) {
    // 1. Validate business hours BEFORE password verification
    await this.validateBusinessHours();

    // 2. Track login attempt
    this.trackLoginAttempt(ipAddress, true);

    // 3. Handle MFA flow (extracted to reduce duplication)
    const mfaResult = await this.handleMfaFlow(
      staff,
      password,
      'NORMAL_STAFF',
      ipAddress,
      userAgent,
    );

    if (mfaResult.requiresMfa) {
      return mfaResult.response;
    }

    // 4. Verify password (if not already verified in MFA flow)
    if (!mfaResult.passwordValid) {
      const isPasswordValid = await bcrypt.compare(password, staff.password);

      if (!isPasswordValid) {
        await this.handleFailedPasswordAttempt(
          staff.id,
          'NORMAL_STAFF',
          ipAddress,
          userAgent,
        );
        throw new UnauthorizedException(
          this.ERROR_MESSAGES.INVALID_CREDENTIALS,
        );
      }
    }

    // 5. Password verified - complete login
    return this.completeLogin(
      staff,
      ipAddress,
      userAgent,
      request,
      response,
      false, // isSuperAdmin
    );
  }

  private async createStaffSession(
    staffId: string,
    ipAddress: string,
    userAgent: string,
    request: Request,
  ): Promise<string> {
    // Generate cryptographically secure session ID
    const _sghs_staffId = this.generateSecureSessionId();
    // const expiresAt = new Date(Date.now() + this.SESSION_DURATION);
    const deviceFingerprint = this.createDeviceFingerprint(request);

    // Enforce max concurrent sessions
    await this.enforceConcurrentSessionLimit(staffId);

    const metadata: SessionMetadata = {
      loginMethod: 'password',
      deviceType: this.detectDeviceType(userAgent),
    };

    // Create session in database
    await this.prisma.staffSession.create({
      data: {
        id: _sghs_staffId,
        staffId: staffId,
        ipAddress,
        userAgent,
        deviceFingerprint,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        lastActivityAt: new Date(),
        isActive: true,
        metadata: { ...metadata },
      },
    });

    return _sghs_staffId;
  }

  private generateSecureSessionId(): string {
    return crypto.randomBytes(32).toString('base64url');
  }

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

  private detectDeviceType(userAgent: string): string {
    if (/mobile/i.test(userAgent)) return 'mobile';
    if (/tablet/i.test(userAgent)) return 'tablet';
    return 'desktop';
  }

  private setSessionCookie(response: Response, _sghs_staffId: string): void {
    // const isProduction = process.env.NODE_ENV === 'production';

    // response.cookie('_sghs_staffId', _sghs_staffId, {
    //   httpOnly: true,
    //   secure: isProduction,
    //   sameSite: isProduction ? 'none' : 'lax',
    //   domain: isProduction ? '.sghs.so' : undefined,
    //   maxAge: this.COOKIE_MAX_AGE, // 12 hours - matches ABSOLUTE_TIMEOUT in session management
    //   path: '/',
    // });

    response.cookie('_sghs_staffId', _sghs_staffId, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      domain: 'sghs.so',
      maxAge: this.COOKIE_MAX_AGE, // 12 hours - matches ABSOLUTE_TIMEOUT in session management
      path: '/',
    });
  }

  private async enforceConcurrentSessionLimit(staffId: string): Promise<void> {
    // Get staff to determine policy type
    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
      include: { role: true },
    });

    const isSuperAdmin =
      staff?.status === 'ACTIVE' &&
      staff?.role?.type === 'System' &&
      staff?.role?.name === 'Super Administrator';

    const policyType = isSuperAdmin ? 'SUPER_ADMIN' : 'NORMAL_STAFF';
    const maxSessions = await this.getMaxConcurrentSessions(policyType);

    const activeSessions = await this.prisma.staffSession.count({
      where: { staffId, isActive: true },
    });

    if (activeSessions >= maxSessions) {
      // Terminate oldest session
      const oldestSession = await this.prisma.staffSession.findFirst({
        where: { staffId, isActive: true },
        orderBy: { lastActivityAt: 'asc' },
      });

      if (oldestSession) {
        await this.prisma.staffSession.update({
          where: { id: oldestSession.id },
          data: {
            isActive: false,
          },
        });
      }
    }
  }

  private async superAdminLogin(
    staff: StaffWithRole,
    ipAddress: string,
    userAgent: string,
    password: string,
    request: Request,
    response: Response,
  ) {
    // 1. Validate IP whitelist BEFORE password verification
    await this.validateSuperAdminIP(ipAddress, staff.id);

    // 2. Validate geolocation BEFORE password verification
    await this.validateSuperAdminGeolocation(ipAddress, staff.id);

    // 3. Track login attempt
    this.trackLoginAttempt(ipAddress, true);

    // 4. Handle MFA flow (extracted to reduce duplication)
    const mfaResult = await this.handleMfaFlow(
      staff,
      password,
      'SUPER_ADMIN',
      ipAddress,
      userAgent,
    );

    if (mfaResult.requiresMfa) {
      return mfaResult.response;
    }

    // 5. Verify password (if not already verified in MFA flow)
    if (!mfaResult.passwordValid) {
      const isPasswordValid = await bcrypt.compare(password, staff.password);

      if (!isPasswordValid) {
        await this.handleFailedPasswordAttempt(
          staff.id,
          'SUPER_ADMIN',
          ipAddress,
          userAgent,
        );
        throw new UnauthorizedException(
          this.ERROR_MESSAGES.INVALID_CREDENTIALS,
        );
      }
    }

    // 6. Password verified - complete login
    return this.completeLogin(
      staff,
      ipAddress,
      userAgent,
      request,
      response,
      true, // isSuperAdmin
    );
  }

  /**
   * Verify MFA code and finalize login
   * @param tempToken
   * @param mfaCode
   * @param request
   */
  async verifyMfa(
    tempToken: string,
    mfaCode: string,
    request: Request,
    response: Response,
  ): Promise<LoginResponse> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    // 1. Check MFA rate limiting BEFORE retrieving session
    const rateLimitCheck = this.checkMfaRateLimit(tempToken);
    if (!rateLimitCheck.allowed) {
      // Log suspicious activity
      try {
        await this.auditLogsService.createAuditLog({
          staffId: undefined,
          action: AuditAction.SUSPICIOUS_ACTIVITY,
          description: `Too many MFA verification attempts for session: ${tempToken.substring(0, 8)}...`,
          resource: AuditResource.AUTHENTICATION,
          resourceId: tempToken,
          ipAddress,
          userAgent,
          status: AuditStatus.FAILED,
        });
      } catch (error) {
        console.error('Failed to log MFA rate limit violation:', error);
      }

      throw new UnauthorizedException(
        this.ERROR_MESSAGES.MFA_TOO_MANY_ATTEMPTS,
      );
    }

    // 2. Retrieve and validate MFA session (check expiry again after rate limit)
    const mfaSession = await this.retrieveTempToken(tempToken);

    if (!mfaSession) {
      throw new UnauthorizedException(this.ERROR_MESSAGES.MFA_SESSION_EXPIRED);
    }

    // Double-check expiry to prevent race condition
    if (mfaSession.expiresAt < new Date()) {
      // Clean up expired session
      await this.prisma.staffMfaSession.deleteMany({
        where: { token: tempToken },
      });
      throw new UnauthorizedException(this.ERROR_MESSAGES.MFA_SESSION_EXPIRED);
    }

    // 3. Find staff
    const staff = await this.prisma.staff.findUnique({
      where: { id: mfaSession.staffId, deactivatedAt: null },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    if (!staff) {
      throw new UnauthorizedException(this.ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    // 4. Verify MFA code
    const isValid = await this.mfaService.verifyTOTP(staff.id, mfaCode);

    if (!isValid) {
      // Track failed attempt
      this.recordMfaAttempt(tempToken, false);

      // Log failed MFA attempt
      try {
        await this.auditLogsService.createAuditLog({
          staffId: staff.id,
          action: AuditAction.LOGIN_FAILED,
          description: 'Invalid MFA code provided',
          resource: AuditResource.AUTHENTICATION,
          resourceId: staff.id,
          ipAddress,
          userAgent,
          status: AuditStatus.FAILED,
        });
      } catch (error) {
        console.error('Failed to log MFA failure:', error);
      }

      throw new UnauthorizedException(this.ERROR_MESSAGES.MFA_INVALID);
    }

    // 5. MFA verified - record success and clean up session
    this.recordMfaAttempt(tempToken, true);
    await this.prisma.staffMfaSession.deleteMany({
      where: { token: tempToken },
    });

    // 6. Finalize login
    return this.finalizeLogin(staff, ipAddress, userAgent, request, response);
  }

  /**
   * Finalize login after MFA verification
   */
  private async finalizeLogin(
    staff: StaffWithRole,
    ipAddress: string,
    userAgent: string,
    request: Request,
    response: Response,
  ) {
    // Reset failed attempts & update last login
    await this.prisma.staff.update({
      where: { id: staff.id },
      data: {
        failedLoginAttempts: 0,
        lastLogin: new Date(),
        lastIpAddress: ipAddress,
        lastUserAgent: userAgent,
        totalLogins: { increment: 1 },
      },
    });

    // Generate staff session ID
    const _sghs_staffId = await this.createStaffSession(
      staff.id,
      ipAddress,
      userAgent,
      request,
    );

    // Extract permissions
    const permissions =
      staff.role?.permissions?.map((p) => p.permission.value) || [];

    // Set secure HTTP-only cookie
    this.setSessionCookie(response, _sghs_staffId);

    // Audit log
    try {
      await this.auditLogsService.createAuditLog({
        staffId: staff.id,
        action: AuditAction.LOGIN,
        status: AuditStatus.SUCCESS,
        ipAddress,
        userAgent,
        description: 'Successful login with MFA',
        resource: AuditResource.AUTHENTICATION,
        resourceId: staff.id,
      });
    } catch (err) {
      console.error('Failed to create audit log for MFA login:', err);
    }

    if (!staff.role) {
      throw new InternalServerErrorException('Staff role not found');
    }

    return {
      status: 'SUCCESS',
      message: 'Login successful',
      _sghs_staffId: _sghs_staffId,
      staff: {
        id: staff.id,
        email: staff.email,
        firstName: staff.firstName,
        lastName: staff.lastName,
        middleName: staff.middleName,
        role: {
          id: staff.role.id,
          name: staff.role.name,
          type: staff.role.type,
          status: staff.role.status,
        } as unknown as StaffRole,
        permissions: permissions as StaffPermission[],
        profileImage: staff.profileImage,
      },
    } satisfies LoginSuccessResponse;
  }

  /**
   * Logout - Accept token parameter as string
   */
  async logout(_sghs_staffId: string, request: Request, response: Response) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    if (_sghs_staffId) {
      // Get session to retrieve staffId for audit log
      const session = await this.prisma.staffSession.findUnique({
        where: { id: _sghs_staffId },
        select: { staffId: true },
      });

      // Invalidate session in database
      await this.prisma.staffSession.update({
        where: { id: _sghs_staffId },
        data: {
          isActive: false,
        },
      });

      // Create Audit Log (Success)
      if (session) {
        try {
          await this.auditLogsService.createAuditLog({
            staffId: session.staffId,
            action: AuditAction.LOGOUT,
            description: 'User logged out',
            resource: AuditResource.AUTHENTICATION,
            resourceId: _sghs_staffId,
            ipAddress,
            userAgent,
            status: AuditStatus.SUCCESS,
          });
        } catch (err) {
          console.error('Failed to create audit log for logout:', err);
        }
      }
    }

    // Clear cookie with environment-based configuration
    // const isProduction = process.env.NODE_ENV === 'production';
    // response.clearCookie('_sghs_staffId', {
    //   httpOnly: true,
    //   secure: isProduction,
    //   sameSite: isProduction ? 'none' : 'lax',
    //   domain: isProduction ? '.sghs.so' : undefined,
    //   path: '/',
    // });

    response.clearCookie('_sghs_staffId', {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      domain: 'sghs.so',
      path: '/',
    });

    return { message: 'Logged out successfully' };
  }

  /**
   * Logout from all devices
   * AUDIT: Added audit log for security.
   */
  async logoutAllDevices(staffId: string) {
    // Get the staff member to log the action
    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
      select: { id: true },
    });

    if (!staff) {
      throw new NotFoundException('Staff member not found');
    }

    if (staff) {
      // Invalidate all active sessions for the staff member
      await this.prisma.staffSession.updateMany({
        where: { staffId: staff.id, isActive: true },
        data: {
          isActive: false,
        },
      });

      try {
        await this.auditLogsService.createAuditLog({
          staffId: staffId,
          action: AuditAction.LOGOUT_ALL,
          description: `User forced logout from all devices.`,
          resource: AuditResource.AUTHENTICATION,
          resourceId: staffId,
          ipAddress: 'N/A',
          userAgent: 'N/A',
          status: AuditStatus.SUCCESS,
        });
      } catch (err) {
        console.error(
          'Failed to create audit log for logout all devices:',
          err,
        );
      }
    }

    return { message: 'Logged out from all devices' };
  }

  /**
   * Lightweight session validation for middleware.
   */
  async validateSession(staffId: string): Promise<{
    id: string;
    email: string;
    fullName: string | null;
    role: string;
    roleType: string;
  }> {
    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
      select: {
        id: true,
        email: true,
        firstName: true,
        middleName: true,
        lastName: true,
        role: {
          select: {
            name: true,
            type: true,
          },
        },
      },
    });

    if (!staff || !staff.role) {
      throw new UnauthorizedException('User not found or role unassigned');
    }

    const fullName = [staff.firstName, staff.middleName, staff.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();

    return {
      id: staff.id,
      email: staff.email,
      fullName: fullName || null,
      role: staff.role.name,
      roleType: staff.role.type,
    };
  }

  /**
   * Get current user
   * RBAC: Fetches role and permissions for response.
   */
  async getCurrentUser(staffId: string) {
    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });

    if (!staff || !staff.role) {
      throw new UnauthorizedException('User not found or role unassigned');
    }

    const permissions = staff.role.permissions.map((rp) => rp.permission.value);

    return {
      id: staff.id,
      email: staff.email,
      firstName: staff.firstName,
      lastName: staff.lastName,
      middleName: staff.middleName,
      role: staff.role.name,
      roleType: staff.role.type,
      permissions: permissions,
      profileImage: staff.profileImage,
    };
  }

  // AUTH SECURITY METHODS

  /**
   * Terminate existing Super Admin sessions
   */
  private async terminateExistingSuperAdminSessions(
    staffId: string,
  ): Promise<void> {
    // Remove from in-memory sessions
    for (const [sessionId, session] of this.activeSessions.entries()) {
      if (session.staffId === staffId && session.isSuperAdmin) {
        this.activeSessions.delete(sessionId);
      }
    }

    // Deactivate sessions in database
    await this.prisma.staffSession.updateMany({
      where: { staffId, isActive: true },
      data: {
        isActive: false,
        expiresAt: new Date(),
        metadata: {
          reason: 'new_super_admin_session',
        },
      },
    });

    // Revoke all refresh tokens for this Super Admin
    await this.prisma.refreshToken.updateMany({
      where: { staffId },
      data: { isRevoked: true },
    });
  }

  /**
   * Validate IP address for Super Admin
   */
  private async validateSuperAdminIP(
    ipAddress: string,
    staffId: string,
  ): Promise<void> {
    const policy = await this.getSecurityPolicy('SUPER_ADMIN');

    if (!policy?.ipWhitelistEnabled) {
      return;
    }

    // Check if IP is in whitelist
    if (!policy.allowedIPs.includes(ipAddress)) {
      // Log unauthorized access attempt
      try {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: AuditAction.SUPER_ADMIN_IP_BLOCKED,
          description: `Super Admin login attempt from unauthorized IP: ${ipAddress}`,
          resource: AuditResource.AUTHENTICATION,
          resourceId: staffId,
          ipAddress,
          userAgent: 'N/A',
          status: AuditStatus.FAILED,
        });
      } catch (err) {
        console.error(
          'Failed to create audit log for unauthorized Super Admin IP access:',
          err,
        );
      }

      // Send security alert email
      try {
        const staff = await this.prisma.staff.findUnique({
          where: { id: staffId },
        });
        if (staff) {
          await this.mailService.sendSecurityAlert(
            staff.email,
            'Unauthorized IP Access Attempt',
            `An attempt was made to access your Super Admin account from an unauthorized IP address: ${ipAddress}`,
          );
        }
      } catch (err) {
        console.error(
          'Failed to send security alert email for unauthorized Super Admin IP access:',
          err,
        );
      }

      throw new ForbiddenException(
        'Access denied: Your IP address is not authorized for Super Admin access',
      );
    }
  }

  /**
   * Validate geographic location for Super Admin
   */
  private async validateSuperAdminGeolocation(
    ipAddress: string,
    staffId: string,
    forwardedFor?: string,
  ): Promise<void> {
    const policy = await this.getSecurityPolicy('SUPER_ADMIN');

    if (!policy?.geoRestrictionEnabled) return;

    const isTrustedProxy = policy.trustedProxies?.some((proxy) =>
      ipAddress.startsWith(proxy),
    );

    // Extract client IP safely behind trusted proxies
    const clientIp =
      isTrustedProxy && forwardedFor
        ? forwardedFor.split(',')[0].trim()
        : ipAddress;

    // Skip local dev
    if (['127.0.0.1', '::1'].includes(clientIp)) return;

    const geo = geoip.lookup(clientIp);

    if (!geo) {
      try {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'SUPER_ADMIN_GEO_UNKNOWN',
          description: `Could not determine location for IP: ${clientIp}`,
          resource: 'auth',
          resourceId: staffId,
          ipAddress: clientIp,
          userAgent: 'N/A',
          status: 'failed',
        });
      } catch (err) {
        console.error(
          'Failed to create audit log for unknown Super Admin geolocation:',
          err,
        );
      }
      return;
    }

    // Optional: integrate with VPN detection API (e.g., ipdata, ipregistry)
    if (policy.vpnCheckEnabled) {
      // ...call API to verify VPN status
    }

    if (!policy.allowedCountries.includes(geo.country)) {
      try {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: 'SUPER_ADMIN_GEO_BLOCKED',
          description: `Super Admin login attempt from unauthorized country: ${geo.country}`,
          resource: 'auth',
          resourceId: staffId,
          ipAddress: clientIp,
          userAgent: 'N/A',
          status: 'failed',
        });
      } catch (err) {
        console.error(
          'Failed to create audit log for blocked Super Admin geolocation:',
          err,
        );
      }

      throw new ForbiddenException(
        `Access denied: Super Admin access not permitted from ${geo.country}`,
      );
    }
  }

  /**
   * Validate business hours for Normal Staff
   */
  private async validateBusinessHours(): Promise<void> {
    const policy = await this.getSecurityPolicy('NORMAL_STAFF');

    if (!policy?.businessHoursOnly) {
      return;
    }

    const now = new Date();
    const hour = now.getHours();
    const day = now.getDay();

    // Check if within allowed hours
    const start = policy.allowedHoursStart;
    const end = policy.allowedHoursEnd;
    if (start == null || end == null) {
      throw new InternalServerErrorException(
        'Business hours policy is not properly configured.',
      );
    }
    if (hour < start || hour >= end) {
      throw new ForbiddenException(
        this.ERROR_MESSAGES.BUSINESS_HOURS_RESTRICTED,
      );
    }

    // Check if within allowed days
    if (!policy.allowedDays.includes(day)) {
      throw new ForbiddenException(
        this.ERROR_MESSAGES.BUSINESS_HOURS_RESTRICTED,
      );
    }
  }

  /**
   * Verify TOTP (Time-based One-Time Password) for MFA
   */

  /**
   * Create Super Admin session
   */
  // private createSuperAdminSession(
  //   staffId: string,
  //   ipAddress: string,
  //   userAgent: string,
  // ): string {
  //   const sessionId = crypto.randomBytes(32).toString('hex');

  //   this.activeSessions.set(sessionId, {
  //     staffId,
  //     sessionId,
  //     loginAt: new Date(),
  //     lastActivity: new Date(),
  //     ipAddress,
  //     userAgent,
  //     isSuperAdmin: true,
  //   });

  //   return sessionId;
  // }

  /**
   * Validate Super Admin session
   */
  private async validateSuperAdminSession(sessionId: string): Promise<boolean> {
    const session = this.activeSessions.get(sessionId);
    if (!session || !session.isSuperAdmin) {
      return false;
    }

    const now = Date.now();
    const sessionAge = now - session.loginAt.getTime();
    const idleTime = now - session.lastActivity.getTime();

    const policy = await this.getSecurityPolicy('SUPER_ADMIN');

    if (!policy) {
      return false;
    }

    // Check max session duration
    if (sessionAge > policy.maxSessionDuration) {
      this.activeSessions.delete(sessionId);
      return false;
    }

    // Check idle timeout
    if (idleTime > policy.idleTimeout) {
      this.activeSessions.delete(sessionId);
      return false;
    }

    // Update last activity
    session.lastActivity = new Date();
    return true;
  }

  /**
   * Cleanup expired sessions
   */
  private async cleanupExpiredSessions(): Promise<void> {
    const now = Date.now();

    for (const [sessionId, session] of this.activeSessions.entries()) {
      const sessionAge = now - session.loginAt.getTime();
      const idleTime = now - session.lastActivity.getTime();

      const policy = await this.getSecurityPolicy('SUPER_ADMIN');

      if (
        sessionAge > (policy?.maxSessionDuration ?? 0) ||
        idleTime > (policy?.idleTimeout ?? 0)
      ) {
        this.activeSessions.delete(sessionId);
      }
    }
  }

  /**
   * Track login attempt for rate limiting
   */
  private trackLoginAttempt(ipAddress: string, success: boolean): void {
    const attempts = this.loginAttempts.get(ipAddress) || [];

    // Keep only attempts from last hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentAttempts = attempts.filter((a) => a.timestamp > oneHourAgo);

    recentAttempts.push({
      timestamp: new Date(),
      ipAddress,
      success,
    });

    this.loginAttempts.set(ipAddress, recentAttempts);
  }

  // MFA SESSION METHODS
  private async createMfaSession(
    _id: string,
    _ipAddress: string,
    _userAgent: string,
  ): Promise<string> {
    // Create temporary MFA token (5 minute expiry)
    const mfaToken = crypto.randomBytes(32).toString('base64url');
    // TODO: Store in Redis or database with short TTL
    // const ttl = 5 * 60; // 5 minutes
    // await this.redisService.setEx(
    //   `mfa:${mfaToken}`,
    //   ttl,
    //   JSON.stringify({ userId, ipAddress, userAgent }),
    // );

    await this.prisma.staffMfaSession.create({
      data: {
        token: mfaToken,
        staffId: _id,
        ipAddress: _ipAddress,
        userAgent: _userAgent,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes
      },
    });

    return mfaToken;
  }

  private async retrieveTempToken(tempToken: string): Promise<MfaSessionData> {
    const redisStoredMfaData: MfaSessionData | null = null; // await this.redisService.get(`mfa:${mfaToken}`);

    if (redisStoredMfaData) {
      return redisStoredMfaData;
    }

    const dbMfaData: MfaSessionData | null =
      await this.prisma.staffMfaSession.findFirst({
        where: { token: tempToken, expiresAt: { gt: new Date() } },
      });

    if (dbMfaData) {
      return dbMfaData;
    }

    throw new UnauthorizedException('Invalid or expired MFA token');
  }

  /**
   * Ensure security policies exist, create them if missing
   * This is called when creating the first staff member
   */
  private async ensureSecurityPoliciesExist(createdBy: string): Promise<void> {
    // Check if NORMAL_STAFF policy exists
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
          createdBy: createdBy,
        },
      });
    }

    // Check if SUPER_ADMIN policy exists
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
          createdBy: createdBy,
        },
      });
    }
  }

  private async getSecurityPolicy(
    type: string,
    useCache = true,
  ): Promise<SecurityPolicy | null> {
    // Check cache first
    if (useCache) {
      const cached = this.policyCache.get(type);
      if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
        return cached.policy;
      }
    }

    let policy: SecurityPolicy | null = null;

    if (type === 'SUPER_ADMIN') {
      policy = await this.prisma.securityPolicy.findUnique({
        where: { type: 'SUPER_ADMIN' },
      });
    } else if (type === 'NORMAL_STAFF') {
      policy = await this.prisma.securityPolicy.findUnique({
        where: { type: 'NORMAL_STAFF' },
      });

      // Return null if policy doesn't exist - callers should use defaults
      // This allows the system to work even if the policy hasn't been created yet
    }

    // Update cache
    if (useCache) {
      this.policyCache.set(type, {
        policy,
        timestamp: Date.now(),
      });
    }

    return policy;
  }

  /**
   * Get maximum failed login attempts from security policy
   */
  private async getMaxFailedAttempts(
    policyType: 'SUPER_ADMIN' | 'NORMAL_STAFF',
  ): Promise<number> {
    const policy = await this.getSecurityPolicy(policyType);
    if (policy?.maxFailedLoginAttempts != null) {
      return policy.maxFailedLoginAttempts;
    }
    // Fallback to defaults
    return policyType === 'SUPER_ADMIN'
      ? this.DEFAULT_SUPER_ADMIN_MAX_FAILED_ATTEMPTS
      : this.DEFAULT_MAX_FAILED_ATTEMPTS;
  }

  /**
   * Get account lockout duration in minutes from security policy
   */
  private async getLockoutDurationMinutes(
    policyType: 'SUPER_ADMIN' | 'NORMAL_STAFF',
  ): Promise<number> {
    const policy = await this.getSecurityPolicy(policyType);
    if (policy?.accountLockDurationMinutes != null) {
      return policy.accountLockDurationMinutes;
    }
    return this.DEFAULT_LOCKOUT_DURATION_MINUTES;
  }

  /**
   * Get password expiry days from security policy
   */
  private async getPasswordExpiryDays(
    policyType: 'SUPER_ADMIN' | 'NORMAL_STAFF',
  ): Promise<number> {
    const policy = await this.getSecurityPolicy(policyType);
    if (policy?.passwordExpiryDays != null && policy.passwordExpiryDays > 0) {
      return policy.passwordExpiryDays;
    }
    return this.DEFAULT_PASSWORD_EXPIRY_DAYS;
  }

  /**
   * Get maximum concurrent sessions from security policy
   */
  private async getMaxConcurrentSessions(
    policyType: 'SUPER_ADMIN' | 'NORMAL_STAFF',
  ): Promise<number> {
    const policy = await this.getSecurityPolicy(policyType);
    if (policy?.maxConcurrentSessions != null) {
      return policy.maxConcurrentSessions;
    }
    return this.DEFAULT_MAX_SESSIONS_PER_USER;
  }

  /**
   * Clear expired entries from policy cache
   */
  private clearExpiredPolicyCache(): void {
    const now = Date.now();
    for (const [key, value] of this.policyCache.entries()) {
      if (now - value.timestamp >= this.CACHE_TTL) {
        this.policyCache.delete(key);
      }
    }
  }

  /**
   * Clear policy cache (useful for testing or when policies are updated)
   */
  public clearPolicyCache(): void {
    this.policyCache.clear();
  }

  /**
   * Handle MFA flow logic (extracted to reduce duplication)
   */
  private async handleMfaFlow(
    staff: StaffWithRole,
    password: string,
    policyType: 'SUPER_ADMIN' | 'NORMAL_STAFF',
    ipAddress: string,
    userAgent: string,
  ): Promise<{
    requiresMfa: boolean;
    passwordValid: boolean;
    response?: LoginResponse;
  }> {
    const requiresMfaVerification = staff.twoFactorEnabled;
    const policy = await this.getSecurityPolicy(policyType);

    // Case 1: MFA required by policy but not set up
    if (policy?.mfaRequired && !requiresMfaVerification) {
      // Verify password first
      const isPasswordValid = await bcrypt.compare(password, staff.password);
      if (!isPasswordValid) {
        throw new UnauthorizedException(
          this.ERROR_MESSAGES.INVALID_CREDENTIALS,
        );
      }

      // Password valid - reset failed attempts
      await this.prisma.staff.update({
        where: { id: staff.id },
        data: { failedLoginAttempts: 0 },
      });

      return {
        requiresMfa: true,
        passwordValid: true,
        response: {
          status: 'MFA_SETUP_REQUIRED' as const,
          message: this.ERROR_MESSAGES.MFA_REQUIRED,
        },
      };
    }

    // Case 2: MFA required by policy and set up, OR MFA optional but enabled
    if (
      (policy?.mfaRequired && requiresMfaVerification) ||
      (!policy?.mfaRequired && requiresMfaVerification)
    ) {
      // Verify password first
      const isPasswordValid = await bcrypt.compare(password, staff.password);
      if (!isPasswordValid) {
        throw new UnauthorizedException(
          this.ERROR_MESSAGES.INVALID_CREDENTIALS,
        );
      }

      // Password valid - reset failed attempts
      await this.prisma.staff.update({
        where: { id: staff.id },
        data: { failedLoginAttempts: 0 },
      });

      // Create MFA session
      const tempToken = await this.createMfaSession(
        staff.id,
        ipAddress,
        userAgent,
      );

      return {
        requiresMfa: true,
        passwordValid: true,
        response: {
          status: 'MFA_REQUIRED',
          message: 'Enter your 2FA code',
          tempToken,
        },
      };
    }

    // Case 3: No MFA required
    return {
      requiresMfa: false,
      passwordValid: false, // Will be verified in calling method
    };
  }

  /**
   * Handle failed password attempt with atomic update (prevents race conditions)
   */
  private async handleFailedPasswordAttempt(
    staffId: string,
    policyType: 'SUPER_ADMIN' | 'NORMAL_STAFF',
    ipAddress: string,
    userAgent: string,
  ): Promise<void> {
    // Track failed login attempt for suspicious activity detection
    this.trackLoginAttempt(ipAddress, false);

    const maxAttempts = await this.getMaxFailedAttempts(policyType);

    // Atomic increment of failed attempts (prevents race conditions)
    const result = await this.prisma.staff.update({
      where: {
        id: staffId,
        accountLocked: false, // Only update if not already locked
      },
      data: {
        failedLoginAttempts: { increment: 1 },
      },
      select: {
        id: true,
        failedLoginAttempts: true,
        email: true,
        firstName: true,
        accountLocked: true,
      },
    });

    // If update succeeded (account wasn't locked), check if we should lock now
    if (result && result.failedLoginAttempts >= maxAttempts) {
      // Lock the account atomically
      await this.prisma.staff.update({
        where: { id: staffId },
        data: {
          accountLocked: true,
          // Store lockout timestamp in metadata or use a separate field
          // For now, we'll use lastLogin as fallback
        },
      });

      // Send lockout email
      void this.mailService.sendAccountLockedEmail(
        result.email,
        result.firstName,
      );
    }

    // Log failed attempt
    try {
      const action =
        policyType === 'SUPER_ADMIN'
          ? AuditAction.SUPER_ADMIN_LOGIN_FAILED
          : AuditAction.LOGIN_FAILED;

      await this.auditLogsService.createAuditLog({
        staffId: staffId,
        action,
        description: `Invalid password attempt (${result?.failedLoginAttempts || 'unknown'}/${maxAttempts})`,
        resource: AuditResource.AUTHENTICATION,
        resourceId: staffId,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });
    } catch (error) {
      console.error('Audit log creation failed:', error);
    }

    // If account is now locked, throw appropriate error
    if (result && result.failedLoginAttempts >= maxAttempts) {
      throw new UnauthorizedException(this.ERROR_MESSAGES.ACCOUNT_LOCKED);
    }
  }

  /**
   * Complete login process (create session, set cookie, audit log)
   */
  private async completeLogin(
    staff: StaffWithRole,
    ipAddress: string,
    userAgent: string,
    request: Request,
    response: Response,
    isSuperAdmin: boolean,
  ): Promise<LoginSuccessResponse> {
    const permissions =
      staff.role?.permissions?.map((rp) => rp.permission.value) || [];

    // Get policy for session management
    const policyType = isSuperAdmin ? 'SUPER_ADMIN' : 'NORMAL_STAFF';
    const policy = await this.getSecurityPolicy(policyType);

    // Terminate existing sessions if policy requires single session
    if (isSuperAdmin && policy?.maxConcurrentSessions === 1) {
      await this.terminateExistingSuperAdminSessions(staff.id);
    }

    // Reset failed attempts and update last login
    await this.prisma.staff.update({
      where: { id: staff.id },
      data: {
        failedLoginAttempts: 0,
        lastLogin: new Date(),
        totalLogins: { increment: 1 },
        lastIpAddress: ipAddress,
        lastUserAgent: userAgent,
      },
    });

    // Create session
    const _sghs_staffId = await this.createStaffSession(
      staff.id,
      ipAddress,
      userAgent,
      request,
    );

    // Set secure HTTP-only cookie
    this.setSessionCookie(response, _sghs_staffId);

    // Audit logging
    try {
      const action = isSuperAdmin
        ? AuditAction.SUPER_ADMIN_LOGIN
        : AuditAction.LOGIN;

      const description = isSuperAdmin
        ? `Super Admin successful login from ${ipAddress}`
        : 'Successful login';

      await this.auditLogsService.createAuditLog({
        staffId: staff.id,
        action,
        description,
        resource: AuditResource.AUTHENTICATION,
        resourceId: staff.id,
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });

      // Create recent activity
      await this.prisma.recentActivity.create({
        data: {
          staffId: staff.id, // Use staffId for admin backend (not userId)
          type: recentActions.LOGIN,
          description: 'You just logged in successfully',
          timestamp: new Date(),
          icon: 'login',
        },
      });
    } catch (error) {
      console.error('Audit log or recent activity creation failed:', error);
    }

    // Send security notification for Super Admin
    if (isSuperAdmin) {
      void this.mailService.sendSecurityAlert(
        staff.email,
        'Super Admin Login Notification',
        `Your Super Admin account was accessed from IP: ${ipAddress} at ${new Date().toLocaleString()}`,
        'info',
      );
    }

    return {
      status: 'SUCCESS',
      message: 'Login successful',
      _sghs_staffId,
      staff: {
        id: staff.id,
        email: staff.email,
        firstName: staff.firstName,
        lastName: staff.lastName,
        middleName: staff.middleName,
        role: (staff.role?.name as StaffRole) ?? (null as unknown as StaffRole),
        permissions: permissions as StaffPermission[],
        profileImage: staff.profileImage,
      },
    };
  }

  /**
   * Check MFA rate limiting for a session token
   */
  private checkMfaRateLimit(tempToken: string): { allowed: boolean } {
    const attempts = this.mfaSessionAttempts.get(tempToken);

    if (!attempts) {
      return { allowed: true };
    }

    const now = Date.now();
    const windowStart = now - this.MFA_ATTEMPT_WINDOW_MS;

    // Clean up old attempts outside the window
    if (attempts.firstAttempt.getTime() < windowStart) {
      this.mfaSessionAttempts.delete(tempToken);
      return { allowed: true };
    }

    // Check if exceeded max attempts
    if (attempts.attempts >= this.MAX_MFA_ATTEMPTS) {
      return { allowed: false };
    }

    return { allowed: true };
  }

  /**
   * Record MFA attempt (success or failure)
   */
  private recordMfaAttempt(tempToken: string, success: boolean): void {
    if (success) {
      // Clear attempts on success
      this.mfaSessionAttempts.delete(tempToken);
      return;
    }

    // Record failed attempt
    const existing = this.mfaSessionAttempts.get(tempToken);
    if (existing) {
      existing.attempts += 1;
    } else {
      this.mfaSessionAttempts.set(tempToken, {
        attempts: 1,
        firstAttempt: new Date(),
      });
    }
  }

  /**
   * Check for suspicious login patterns (works with or without staffId)
   */
  private async detectSuspiciousActivity(
    ipAddress: string,
    staffId: string | null,
  ): Promise<void> {
    const attempts = this.loginAttempts.get(ipAddress) || [];
    const recentFailures = attempts.filter(
      (a) => !a.success && a.timestamp > new Date(Date.now() - 15 * 60 * 1000),
    );

    // If more than 5 failed attempts in 15 minutes
    if (recentFailures.length >= 5) {
      try {
        await this.auditLogsService.createAuditLog({
          staffId: staffId ?? undefined,
          action: AuditAction.SUSPICIOUS_LOGIN_ACTIVITY,
          description: `Multiple failed login attempts detected from IP: ${ipAddress}`,
          resource: AuditResource.AUTHENTICATION,
          resourceId: staffId || ipAddress,
          ipAddress,
          userAgent: 'N/A',
          status: AuditStatus.FAILED,
        });
      } catch (err) {
        console.error(
          'Failed to create audit log for suspicious login activity:',
          err,
        );
      }

      throw new UnauthorizedException(this.ERROR_MESSAGES.SUSPICIOUS_ACTIVITY);
    }
  }
}
