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
  // Constants for security settings
  private readonly MAX_FAILED_ATTEMPTS = 5;
  private readonly LOCKOUT_DURATION_MINUTES = 30;
  private readonly PASSWORD_EXPIRY_DAYS = 90;
  // private readonly SESSION_DURATION = 60 * 60 * 1000; // 1 hour
  private readonly MAX_SESSIONS_PER_USER = 5;

  // Super Admin specific
  private readonly SUPER_ADMIN_MAX_FAILED_ATTEMPTS = 3;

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
    try {
      await this.auditLogsService.createAuditLog({
        staffId: createdBy ?? undefined,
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
    }

    try {
      await this.mailService.sendSignupEmail(email, verificationToken);
    } catch (error) {
      console.error('Email sending failed:', error);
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
    console.log('token', token);
    try {
      const newStaffToken = await this.prisma.newStaffToken.findFirst({
        where: {
          token,
        },
      });

      console.log('newStaffToken', newStaffToken);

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

    // Hash password
    const passwordHash = await bcrypt.hash(dto.password, 10);

    // Calculate password expiry (90 days from now)
    const passwordExpiryDate = new Date();
    passwordExpiryDate.setDate(
      passwordExpiryDate.getDate() + this.PASSWORD_EXPIRY_DAYS,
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
            status: 'PENDING_APPROVAL', // New staff start as pending approval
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

        // Update the signup token as used
        await tx.signupToken.updateMany({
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

    // AUDIT LOGGING - Move outside transaction to avoid timeout
    // This is safe because audit logs are non-critical and failures are handled
    try {
      await this.auditLogsService.createAuditLog({
        staffId: createdBy,
        action: AuditAction.STAFF_CREATE,
        description: `New staff member completed profile: ${email} with role ${role.name}.`,
        resource: AuditResource.STAFF,
        resourceId: result.newStaff.id,
        ipAddress: ipAddress,
        userAgent: userAgent,
        status: AuditStatus.SUCCESS,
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

    // 1. Track login attempt for rate limiting
    // this.trackLoginAttempt(ipAddress, false);

    // 2. Find staff with role and permissions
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

    if (!staff) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // 3. Determine if user is Super Admin
    const isSuperAdmin =
      staff.status === 'ACTIVE' &&
      staff.role?.type === 'System' &&
      staff.role?.name === 'Super Administrator';

    // 4. Check for suspicious activity (ALL USERS)
    await this.detectSuspiciousActivity(ipAddress, staff.id);

    // 5. Check account status (ALL USERS)
    if (staff.status !== 'ACTIVE' && !isSuperAdmin) {
      throw new UnauthorizedException(
        `Account is ${staff.status}. Please contact support.`,
      );
    }

    // 6. Check account lockout (ALL USERS)
    if (staff.accountLocked) {
      // Calculate lockout expiration time
      // Use lastLogin if available, otherwise assume lockout started recently
      const lockoutStartTime =
        staff.lastLogin?.getTime() ??
        Date.now() - this.LOCKOUT_DURATION_MINUTES * 60 * 1000;
      const lockoutTime = new Date(
        lockoutStartTime + this.LOCKOUT_DURATION_MINUTES * 60 * 1000,
      );

      if (new Date() < lockoutTime) {
        if (isSuperAdmin) {
          throw new UnauthorizedException(
            `Your Super Admin account is locked due to multiple failed login attempts. Please try again after ${lockoutTime.toLocaleString()}.`,
          );
        }
        throw new UnauthorizedException(
          `Account is locked due to multiple failed login attempts. Please try again after ${lockoutTime.toLocaleString()}.`,
        );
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

    // 7. Check password expiry
    if (staff.passwordExpiry && new Date() > staff.passwordExpiry) {
      throw new UnauthorizedException(
        'Your password has expired. Please contact support to reset it.',
      );
    }

    // 8. Route to appropriate login handler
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
    // 8. Audit + notification
    this.trackLoginAttempt(ipAddress, true);

    // 1. Validate business hours (Normal Staff ONLY)
    await this.validateBusinessHours();

    // 2. Check MFA requirement
    const requiresMfaVerification = staff.twoFactorEnabled;
    let isPasswordValid = false;

    const policy = await this.getSecurityPolicy('NORMAL_STAFF');

    // 3. Handle MFA logic
    if (policy?.mfaRequired) {
      if (!requiresMfaVerification) {
        throw new UnauthorizedException(
          'Multi-Factor Authentication is required for staff accounts. Please contact support to set up MFA.',
        );
      }

      isPasswordValid = await bcrypt.compare(password, staff.password);
      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid credentials');
      }

      // Create temporary MFA session
      const tempToken = await this.createMfaSession(
        staff.id,
        ipAddress,
        userAgent,
      );

      return {
        status: 'MFA_REQUIRED',
        message: 'Enter your 2FA code',
        tempToken,
      };
    } else if (!policy?.mfaRequired && requiresMfaVerification) {
      // If MFA is optional but the user has it enabled
      isPasswordValid = await bcrypt.compare(password, staff.password);
      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const tempToken = await this.createMfaSession(
        staff.id,
        ipAddress,
        userAgent,
      );

      return {
        status: 'MFA_REQUIRED',
        message: 'Enter your 2FA code',
        tempToken,
      };
    } else {
      // Normal password verification (no MFA flow)
      isPasswordValid = await bcrypt.compare(password, staff.password);
    }

    // 4. Handle invalid password
    if (!isPasswordValid) {
      const maxAttempts = this.MAX_FAILED_ATTEMPTS;
      const failedAttempts = staff.failedLoginAttempts + 1;
      const shouldLock = failedAttempts >= maxAttempts;

      // Update failed attempts
      await this.prisma.staff.update({
        where: { id: staff.id },
        data: {
          failedLoginAttempts: failedAttempts,
          accountLocked: shouldLock,
        },
      });

      // Log failed attempt
      try {
        await this.auditLogsService.createAuditLog({
          staffId: staff.id,
          action: AuditAction.LOGIN_FAILED,
          description: `Invalid password attempt (${failedAttempts}/${maxAttempts})`,
          resource: AuditResource.AUTHENTICATION,
          resourceId: staff.id,
          ipAddress,
          userAgent,
          status: AuditStatus.FAILED,
        });
      } catch (error) {
        console.error('Audit log creation failed:', error);
      }

      if (shouldLock) {
        void this.mailService.sendAccountLockedEmail(
          staff.email,
          staff.firstName,
        );
        throw new UnauthorizedException(
          'Account locked due to multiple failed login attempts. Please contact support.',
        );
      }

      const attemptsLeft = maxAttempts - failedAttempts;
      throw new UnauthorizedException(
        `Invalid credentials. ${attemptsLeft} attempts remaining before account lockout.`,
      );
    }

    // 5. SESSION MANAGEMENT

    const permissions =
      staff.role?.permissions?.map((rp) => rp.permission.value) || [];

    // 6. Update user data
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

    // Create full session (password validated, no MFA or MFA passed)
    const _sghs_staffId = await this.createStaffSession(
      staff.id,
      ipAddress,
      userAgent,
      request,
    );

    // Set secure HTTP-only cookie
    this.setSessionCookie(response, _sghs_staffId);

    try {
      await this.auditLogsService.createAuditLog({
        staffId: staff.id,
        action: AuditAction.LOGIN,
        description: 'Successful login',
        resource: AuditResource.AUTHENTICATION,
        resourceId: staff.id,
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });

      await this.prisma.recentActivity.create({
        data: {
          userId: staff.id,
          type: recentActions.LOGIN,
          description: 'You just logged in successfully',
          timestamp: new Date(),
          icon: 'login',
        },
      });
    } catch (error) {
      console.error('Audit  log or recent activity creation failed:', error);
    }

    // 9. Return response
    return {
      status: 'SUCCESS' as const,
      message: 'Login successful',
      _sghs_staffId,
      staff: {
        id: staff.id,
        email: staff.email,
        firstName: staff.firstName,
        lastName: staff.lastName,
        middleName: staff.middleName,
        role: staff.role?.name || 'Unknown',
        permissions,
        profileImage: staff.profileImage,
      },
    };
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
    const isProduction = process.env.NODE_ENV === 'production';

    response.cookie('_sghs_staffId', _sghs_staffId, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'none' : 'lax', // Key change
      domain: isProduction ? '.sghs.so' : undefined,
      maxAge: 12 * 60 * 60 * 1000, // 12 hours - matches ABSOLUTE_TIMEOUT in session management
      path: '/',
    });
  }

  private async enforceConcurrentSessionLimit(userId: string): Promise<void> {
    const activeSessions = await this.prisma.session.count({
      where: { userId, isActive: true },
    });

    if (activeSessions >= this.MAX_SESSIONS_PER_USER) {
      // Terminate oldest session
      const oldestSession = await this.prisma.session.findFirst({
        where: { userId, isActive: true },
        orderBy: { lastActivityAt: 'asc' },
      });

      if (oldestSession) {
        await this.prisma.session.update({
          where: { id: oldestSession.id },
          data: {
            isActive: false,
            terminatedAt: new Date(),
            terminationReason: 'concurrent_session_limit',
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
    // Track successful login
    this.trackLoginAttempt(ipAddress, true);

    // 1. Validate IP whitelist (SUPER ADMIN ONLY)
    await this.validateSuperAdminIP(ipAddress, staff.id);

    // 2. Validate geolocation (SUPER ADMIN ONLY)
    await this.validateSuperAdminGeolocation(ipAddress, staff.id);

    // Check if we need to proceed to password check or if we need MFA first
    const requiresMfaVerification = staff.twoFactorEnabled;
    let isPasswordValid: boolean;

    const policy = await this.getSecurityPolicy('SUPER_ADMIN');

    // 4. Check MFA requirement (SUPER ADMIN ONLY - MANDATORY)
    if (policy?.mfaRequired) {
      if (!requiresMfaVerification) {
        // If MFA is required by policy but user has not set it up, force setup
        isPasswordValid = await bcrypt.compare(password, staff.password);

        if (!isPasswordValid) {
          throw new UnauthorizedException('Invalid credentials');
        }

        // Password is valid - reset failed attempts before requiring MFA setup
        await this.prisma.staff.update({
          where: { id: staff.id },
          data: {
            failedLoginAttempts: 0,
          },
        });

        // If password is valid, return MFA setup required response
        return {
          status: 'MFA_SETUP_REQUIRED',
          message:
            'MFA is required for Super Admin accounts. Please set up MFA to continue.',
        };
      }

      isPasswordValid = await bcrypt.compare(password, staff.password);

      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid credentials');
      }

      // Password is valid - reset failed attempts before proceeding to MFA
      await this.prisma.staff.update({
        where: { id: staff.id },
        data: {
          failedLoginAttempts: 0,
        },
      });

      // If password is valid, proceed to verify MFA
      const tempToken = await this.createMfaSession(
        staff.id,
        ipAddress,
        userAgent,
      );

      return {
        status: 'MFA_REQUIRED',
        message: 'Enter your 2FA code',
        tempToken,
      };
    } else if (!policy?.mfaRequired && requiresMfaVerification) {
      isPasswordValid = await bcrypt.compare(password, staff.password);

      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid credentials');
      }

      // Password is valid - reset failed attempts before proceeding to MFA
      await this.prisma.staff.update({
        where: { id: staff.id },
        data: {
          failedLoginAttempts: 0,
        },
      });

      // If password is valid, proceed to verify MFA
      const tempToken = await this.createMfaSession(
        staff.id,
        ipAddress,
        userAgent,
      );

      return {
        status: 'MFA_REQUIRED',
        message: 'Enter your 2FA code',
        tempToken,
      };
    }

    // PASSWORD VERIFICATION
    isPasswordValid = await bcrypt.compare(password, staff.password);

    if (!isPasswordValid) {
      // Determine max attempts based on user type
      const maxAttempts = this.SUPER_ADMIN_MAX_FAILED_ATTEMPTS;

      const failedAttempts = staff.failedLoginAttempts + 1;
      const shouldLock = failedAttempts >= maxAttempts;

      // Update failed attempts and set lockout timestamp
      await this.prisma.staff.update({
        where: { id: staff.id },
        data: {
          failedLoginAttempts: failedAttempts,
          accountLocked: shouldLock,
          // Update lastLogin when locking to track lockout start time
          ...(shouldLock ? { lastLogin: new Date() } : {}),
        },
      });

      // Log failed attempt
      try {
        await this.auditLogsService.createAuditLog({
          staffId: staff.id,
          action: AuditAction.SUPER_ADMIN_LOGIN_FAILED,
          description: `Invalid password attempt (${failedAttempts}/${maxAttempts})`,
          resource: AuditResource.AUTHENTICATION,
          resourceId: staff.id,
          ipAddress,
          userAgent,
          status: AuditStatus.FAILED,
        });
      } catch (error) {
        console.error('Audit log creation failed:', error);
      }

      // Handle account lockout
      if (shouldLock) {
        void this.mailService.sendAccountLockedEmail(
          staff.email,
          staff.firstName,
        );

        throw new UnauthorizedException(
          'Super Admin account locked due to failed attempts. Contact security immediately.',
        );
      }

      const attemptsLeft = maxAttempts - failedAttempts;
      throw new UnauthorizedException(
        `Invalid credentials. ${attemptsLeft} attempts remaining before account lockout.`,
      );
    }

    console.log('Password verified, proceeding to session management');

    // SESSION MANAGEMENT

    // Extract permissions
    const permissions =
      staff.role?.permissions?.map((rp) => rp.permission.value) || [];

    // Terminate existing Super Admin sessions if policy requires
    if (policy?.maxConcurrentSessions === 1) {
      await this.terminateExistingSuperAdminSessions(staff.id);
    }

    // Create new Super Admin session
    const _sghs_staffId = await this.createStaffSession(
      staff.id,
      ipAddress,
      userAgent,
      request,
    );

    // Set secure HTTP-only cookie
    this.setSessionCookie(response, _sghs_staffId);

    // AUDIT LOGGING & NOTIFICATIONS

    // Create audit log
    try {
      await this.auditLogsService.createAuditLog({
        staffId: staff.id,
        action: AuditAction.SUPER_ADMIN_LOGIN,
        description: `Super Admin successful login with MFA from ${ipAddress}`,
        resource: AuditResource.AUTHENTICATION,
        resourceId: staff.id,
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });
    } catch (error) {
      console.error('Audit log creation failed:', error);
    }

    // Send security notification for Super Admin
    void this.mailService.sendSecurityAlert(
      staff.email,
      'Super Admin Login Notification',
      `Your Super Admin account was accessed from IP: ${ipAddress} at ${new Date().toLocaleString()}`,
      'info',
    );

    // RETURN RESPONSE
    return {
      status: 'SUCCESS' as const,
      message: 'Login successful',
      _sghs_staffId,
      staff: {
        id: staff.id,
        email: staff.email,
        firstName: staff.firstName,
        lastName: staff.lastName,
        middleName: staff.middleName,
        role: staff.role?.name ?? null,
        permissions,
        profileImage: staff.profileImage,
      },
    };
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

    const mfaSession = await this.retrieveTempToken(tempToken);

    // IF no valid MFA session OR expired
    if (!mfaSession || mfaSession.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired MFA session');
    }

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

    if (!staff) throw new UnauthorizedException('Account not found');

    // Verify MFA code
    const isValid = await this.mfaService.verifyTOTP(staff.id, mfaCode);
    if (!isValid) throw new UnauthorizedException('Invalid MFA code');

    // MFA passed → finalize login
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
   * Refresh access token
   */
  // async refreshAccessToken(refreshTokenString: string) {
  //   const refreshToken = await this.prisma.refreshToken.findFirst({
  //     where: {
  //       token: refreshTokenString,
  //       expiresAt: { gt: new Date() },
  //       isRevoked: false,
  //     },
  //     include: {
  //       staff: {
  //         include: {
  //           role: {
  //             include: { permissions: { include: { permission: true } } },
  //           },
  //         },
  //       },
  //     },
  //   });

  //   if (!refreshToken) {
  //     throw new UnauthorizedException('Invalid or expired refresh token');
  //   }

  //   const staff = refreshToken.staff;
  //   if (!staff.role) {
  //     throw new InternalServerErrorException(
  //       'Staff record missing assigned role during refresh.',
  //     );
  //   }

  //   const permissions = staff.role.permissions.map((rp) => rp.permission.value);

  //   const accessToken = this.jwtService.sign(
  //     {
  //       sub: staff.id,
  //       email: staff.email,
  //       roleId: staff.roleId,
  //       permissions: permissions, // Include permissions array for guard
  //     } as AccessTokenPayload,
  //     { expiresIn: '15m' },
  //   );

  //   return {
  //     accessToken,
  //     staff: {
  //       id: staff.id,
  //       email: staff.email,
  //       firstName: staff.firstName,
  //       lastName: staff.lastName,
  //       middleName: staff.middleName,
  //       role: staff.role.name, // Return the role name
  //       permissions: permissions,
  //     },
  //   };
  // }

  /**
   * Logout - Accept token parameter as string
   */
  async logout(_sghs_staffId: string, request: Request, response: Response) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    if (_sghs_staffId) {
      // Invalidate session in database
      await this.prisma.session.update({
        where: { id: _sghs_staffId },
        data: {
          isActive: false,
          terminatedAt: new Date(),
          terminationReason: 'logout',
        },
      });

      // Create Audit Log (Success)
      try {
        await this.auditLogsService.createAuditLog({
          staffId: _sghs_staffId,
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

    // Clear cookie
    response.clearCookie('_sghs_staffId', {
      httpOnly: true,
      // secure: process.env.NODE_ENV === 'production',
      // sameSite: 'strict',
      secure: true,
      sameSite: 'none',
      domain: 'sghs.so',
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
      await this.prisma.session.updateMany({
        where: { userId: staff.id, isActive: true },
        data: {
          isActive: false,
          terminatedAt: new Date(),
          terminationReason: 'logout_all',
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
        `Normal Staff access is restricted to business hours (${start}:00 - ${end}:00)`,
      );
    }

    // Check if within allowed days
    if (!policy.allowedDays.includes(day)) {
      throw new ForbiddenException(
        'Normal Staff access is restricted to weekdays only',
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

  /**
   * Check for suspicious login patterns
   */
  private async detectSuspiciousActivity(
    ipAddress: string,
    staffId: string,
  ): Promise<void> {
    const attempts = this.loginAttempts.get(ipAddress) || [];
    const recentFailures = attempts.filter(
      (a) => !a.success && a.timestamp > new Date(Date.now() - 15 * 60 * 1000),
    );

    // If more than 5 failed attempts in 15 minutes
    if (recentFailures.length >= 5) {
      try {
        await this.auditLogsService.createAuditLog({
          staffId,
          action: AuditAction.SUSPICIOUS_LOGIN_ACTIVITY,
          description: `Multiple failed login attempts detected from IP: ${ipAddress}`,
          resource: AuditResource.AUTHENTICATION,
          resourceId: staffId,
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

      throw new UnauthorizedException(
        'Suspicious activity detected. Please try again later or contact support.',
      );
    }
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

  private async getSecurityPolicy(
    type: string,
  ): Promise<SecurityPolicy | null> {
    let policy: SecurityPolicy | null = null;

    if (type === 'SUPER_ADMIN') {
      policy = await this.prisma.securityPolicy.findUnique({
        where: { type: 'SUPER_ADMIN' },
      });
    } else if (type === 'NORMAL_STAFF') {
      policy = await this.prisma.securityPolicy.findUnique({
        where: { type: 'NORMAL_STAFF' },
      });

      if (!policy) {
        throw new UnauthorizedException(
          'Security policy for normal staff not found. Please contact support.',
        );
      }
    }
    return policy;
  }
}
