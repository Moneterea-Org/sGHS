import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { MailService } from '../mail/mail.service';
import * as crypto from 'crypto';
import { Response } from 'express';

import { AuditLogger } from '../sucurity-guards/helpers/audit-logger.helper';
import { Request } from 'express';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import {
  AuditAction,
  recentActions,
} from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';

import { MFAService } from 'src/mfaservice/mfaservice.service';
import { UsersResponseDto } from 'src/users/dto/users.dto';
import { UsersMapper } from 'src/users/user.mapper';
import {
  LoginResponse,
  MfaSessionData,
  SessionMetadata,
  SignupDto,
  UserForLogin,
} from './dto';
import { DocumentsService } from 'src/documents/documents.service';
import { UploadApiResponse } from 'cloudinary';
import { BusinessType, User } from '@prisma/client';

@Injectable()
export class AuthService {
  // Constants for security settings
  private readonly MAX_FAILED_ATTEMPTS = 5;
  private readonly LOCKOUT_DURATION_MINUTES = 30;
  private readonly MAX_SESSIONS_PER_USER = 5;
  private readonly SESSION_DURATION = 1000 * 60 * 15; // 15 minutes

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly auditLogsService: AuditLogsService,
    private readonly mfaService: MFAService,
    private readonly documentsService: DocumentsService,
  ) {}

  /**   * User signup process
   */
  async signup(dto: SignupDto, request: Request) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    //   // Validate required fields
    const missingFields: string[] = [];

    // --- Authentication & Security ---
    if (!dto.accountType) missingFields.push('accountType');
    if (!dto.password) missingFields.push('password');

    // --- Contact & Identity ---
    if (!dto.phone) missingFields.push('phone');
    if (!dto.dateOfBirth) missingFields.push('dateOfBirth');
    if (!dto.firstName) missingFields.push('firstName');
    if (!dto.lastName) missingFields.push('lastName');
    if (!dto.email) missingFields.push('email');

    // --- Legal Agreements ---
    if (!dto.termsAccepted) missingFields.push('termsAccepted');
    if (!dto.privacyPolicyAccepted) missingFields.push('privacyPolicyAccepted');

    if (missingFields.length > 0) {
      throw new BadRequestException(
        `Missing required fields: ${missingFields.join(', ')}`,
      );
    }

    // Validate account type
    if (!['STANDARD', 'BUSINESS'].includes(dto.accountType)) {
      throw new BadRequestException('Invalid account type');
    }

    // Check for active verified user
    const activeUser = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: dto.email }, { phone: dto.phone }],
        status: 'ACTIVE',
        emailVerified: true,
      },
    });

    if (activeUser) {
      throw new BadRequestException('Account already exists. Please login.');
    }

    // Check rate limit - 24 hour cooldown between signup attempts
    const recentToken = await this.prisma.signupToken.findFirst({
      where: {
        email: dto.email,
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (recentToken) {
      const timeLeft = Math.ceil(
        (recentToken.createdAt.getTime() + 24 * 60 * 60 * 1000 - Date.now()) /
          1000,
      );
      const hoursLeft = Math.floor(timeLeft / 3600);
      const minutesLeft = Math.floor((timeLeft % 3600) / 60);

      throw new BadRequestException(
        `A verification email was already sent. Please wait ${hoursLeft}h ${minutesLeft}m before requesting a new one. Check your email inbox including spam folder.`,
      );
    }

    // Clean up pending unverified accounts
    const pendingUser = await this.prisma.user.findFirst({
      where: {
        email: dto.email,
        status: 'PENDING_ACTIVATION',
      },
    });

    if (pendingUser) {
      await this.prisma.$transaction(async (tx) => {
        if (pendingUser.type === 'BUSINESS') {
          await tx.businessProfile.deleteMany({
            where: { userId: pendingUser.id },
          });
        }

        await tx.user.delete({
          where: { id: pendingUser.id },
        });
      });
    }

    // Clean up old expired tokens
    await this.prisma.signupToken.deleteMany({
      where: {
        email: dto.email,
        OR: [{ isUsed: true }, { expiresAt: { lt: new Date() } }],
      },
    });

    // Create new user and token
    const hashedPassword = await bcrypt.hash(dto.password, 12);
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const tokenExpiry = new Date();
    tokenExpiry.setHours(tokenExpiry.getHours() + 24);

    // if profile image is provided, upload to cloudinary
    let accountImage: UploadApiResponse | null = null;

    if (dto.profileImage) {
      accountImage = await this.documentsService.uploadDocument(
        dto.profileImage,
        dto.email,
        'profileImage',
      );
    }

    const user = await this.prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: dto.email,
          phone: dto.phone,
          password: hashedPassword,
          type: dto.accountType,
          firstName: dto.firstName,
          lastName: dto.lastName,
          middleName: dto.middleName,
          dateOfBirth: new Date(dto.dateOfBirth),
          gender: dto.gender,
          status: 'PENDING_ACTIVATION',
          emailVerified: false,
          phoneVerified: false,
          termsAccepted: dto.termsAccepted,
          privacyPolicyAccepted: dto.privacyPolicyAccepted,
          accountPicture: {
            url: accountImage ? accountImage.secure_url : null,
            publicId: accountImage ? accountImage.public_id : null,
            format: accountImage ? accountImage.format : null,
            size: accountImage ? accountImage.bytes : null,
            type: accountImage ? accountImage.resource_type : null,
          },
          createdBy: 'SYSTEM',
          lastIpAddress: ipAddress,
          lastUserAgent: userAgent,
        },
      });

      if (dto.accountType === 'BUSINESS') {
        await tx.businessProfile.create({
          data: {
            userId: newUser.id,
            businessName: dto.businessName ?? '',
            legalName: dto.businessName ?? '',
            registrationNumber: dto.registrationNumber ?? '',
            businessType: dto.businessType ?? BusinessType.SOLE_PROPRIETORSHIP,
            businessPhone: dto.businessPhone ?? '',
            businessEmail: dto.businessEmail ?? '',
            businessCategory: 'OTHER',
            industry: 'Other',
            businessDescription: 'Pending completion',
            registrationType: 'BUSINESS_NAME_REGISTRATION',
            registrationDate: new Date(),
            yearEstablished: new Date().getFullYear(),
            registeredAddress: 'Pending',
            registeredCity: 'Pending',
            registeredRegion: 'Pending',
            directors: [],
            numberOfDirectors: 0,
            beneficialOwners: [],
            numberOfUBOs: 0,
            status: 'PENDING_ACTIVATION',
            createdBy: 'SYSTEM',
            accountPicture: {
              url: accountImage ? accountImage.secure_url : null,
              publicId: accountImage ? accountImage.public_id : null,
              format: accountImage ? accountImage.format : null,
              size: accountImage ? accountImage.bytes : null,
              type: accountImage ? accountImage.resource_type : null,
            },
          },
        });

        await tx.user.update({
          where: { id: newUser.id },
          data: { businessName: dto.businessName },
        });
      }

      await tx.signupToken.create({
        data: {
          email: dto.email,
          token: verificationToken,
          expiresAt: tokenExpiry,
          ipAddress,
        },
      });

      return newUser;
    });

    try {
      await this.mailService.sendSignupEmail(dto.email, verificationToken);
    } catch (error) {
      console.error('Failed to send verification email:', error);
    }

    await this.auditLogsService.createAuditLog({
      userId: user.id || 'N/A',
      action: AuditAction.USER_SIGNUP,
      description: `User registered as ${dto.accountType}`,
      resourceId: user.id || 'N/A',
      resource: AuditResource.AUTHENTICATION,
      ipAddress,
      userAgent,
      status: AuditStatus.SUCCESS,
    });

    return {
      message: 'Verification link sent to your email',
      email: dto.email,
    };
  }

  /**
   * Verify signup token and return user info without activating account.
   * Used by frontend to get user info before completing signup.
   */
  async verifyToken(token: string, request: Request) {
    try {
      // 1. Find the signup token
      const signupToken = await this.prisma.signupToken.findUnique({
        where: { token },
      });

      if (!signupToken) {
        throw new BadRequestException('Invalid or expired verification link');
      }

      // 2. Check if already used
      if (signupToken.isUsed) {
        throw new BadRequestException(
          'This verification link has already been used.',
        );
      }

      // 3. Check if expired
      if (signupToken.expiresAt < new Date()) {
        throw new BadRequestException(
          'This verification link has expired. Please signup again.',
        );
      }

      // 4. Get user info without activating
      const user = await this.prisma.user.findUnique({
        where: { email: signupToken.email },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          middleName: true,
        },
      });

      if (!user) {
        throw new BadRequestException('User not found for this token');
      }
      await this.auditLogsService.createAuditLog({
        userId: user.id,
        action: AuditAction.USER_SIGNUP,
        description: `User verified token for signup: ${user.email}`,
        resourceId: user.id,
        resource: AuditResource.AUTHENTICATION,
        ipAddress: request.ip || 'unknown',
        userAgent: request.headers['user-agent'] || 'unknown',
        status: AuditStatus.SUCCESS,
      });

      return {
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        middleName: user.middleName || undefined,
        purpose: 'signup',
      };
    } catch (error: unknown) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Invalid or expired verification link');
    }
  }

  /**
   * Verify user token from email link.
   * RBAC: Now returns roleId, not role string or permissions array.
   */
  async verifyAccount(token: string, request: Request) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      // 1. Find the signup token first
      const signupToken = await this.prisma.signupToken.findUnique({
        where: { token },
      });

      if (!signupToken) {
        throw new BadRequestException('Invalid or expired verification link');
      }

      // 2. Check if already used
      if (signupToken.isUsed) {
        throw new BadRequestException(
          'This verification link has already been used.',
        );
      }

      // 3. Check if expired
      if (signupToken.expiresAt < new Date()) {
        throw new BadRequestException(
          'This verification link has expired. Please signup again.',
        );
      }

      // 4. Update user and mark token as used in a transaction
      const user = await this.prisma.$transaction(async (tx) => {
        // Update user status
        const updatedUser = await tx.user.update({
          where: { email: signupToken.email },
          data: {
            emailVerified: true,
            status: 'ACTIVE',
          },
        });

        // Mark token as used
        await tx.signupToken.update({
          where: { token },
          data: {
            isUsed: true,
            usedAt: new Date(),
          },
        });

        // Create audit log
        await this.auditLogsService.createAuditLog({
          userId: updatedUser.id,
          action: AuditAction.EMAIL_VERIFIED,
          description: `Email verified for ${signupToken.email}`,
          resourceId: updatedUser.id,
          resource: AuditResource.AUTHENTICATION,
          ipAddress,
          userAgent,
          status: AuditStatus.SUCCESS,
        });

        return updatedUser;
      });

      return {
        message: 'Email verified successfully',
        userId: user.id,
        email: user.email,
        accountType: user.type,
        redirectTo:
          user.type === 'STANDARD' ? '/dashboard' : '/business/dashboard',
      };
    } catch (error: unknown) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Invalid or expired verification link');
    }
  }

  async requestVerificationEmail(email: string, request: Request) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    // Find user by email
    const user = await this.prisma.user.findUnique({
      where: { email },
    });
    if (!user) {
      throw new NotFoundException('Email does not exist');
    }

    // Check if already verified
    if (user.emailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    // Check if previous token sent within 24 hours is still valid
    const recentToken = await this.prisma.signupToken.findFirst({
      where: {
        email,
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // 24 hours ago
        },
        isUsed: false,
      },
    });
    if (recentToken) {
      throw new BadRequestException(
        'A verification email has already been sent recently. Please check your inbox or try again later.',
      );
    }

    // Create new verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const tokenExpiry = new Date();
    tokenExpiry.setHours(tokenExpiry.getHours() + 24);
    await this.prisma.signupToken.create({
      data: {
        email,
        token: verificationToken,
        expiresAt: tokenExpiry,
        isUsed: false,
      },
    });
    // Send verification email
    await this.mailService.sendSignupEmail(email, verificationToken);

    // Audit log
    await this.auditLogsService.createAuditLog({
      userId: user.id,
      action: AuditAction.VERIFICATION_EMAIL_REQUESTED,
      description: `Verification email sent to ${email}`,
      resourceId: user.id,
      resource: AuditResource.AUTHENTICATION,
      ipAddress,
      userAgent,
      status: AuditStatus.SUCCESS,
    });

    return { message: 'Verification email sent successfully' };
  }

  /**
   * Initiate the login process.
   * @param email
   * @param password
   * @param request
   * @return User login response or MFA requirement
   */
  async login(
    email: string,
    password: string,
    request: Request,
    response: Response,
  ): Promise<LoginResponse> {
    const ipAddress = request.ip || 'unknown';
    const userAgent = request.headers['user-agent'] || 'unknown';

    // Record initial login attempt
    await this.prisma.loginAttempt.create({
      data: { email, success: false, ipAddress, userAgent },
    });

    // Find active user
    const user = await this.prisma.user.findFirst({
      where: { email, deactivatedAt: null },
      include: {
        businessProfile: true,
      },
    });

    if (!user) {
      await this.auditLogsService.createAuditLog({
        action: AuditAction.LOGIN_FAILED,
        description: `Failed login attempt for non-existent email: ${email}`,
        resource: AuditResource.AUTHENTICATION,
        resourceId: email,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check for suspicious activity
    await this.detectSuspiciousActivity(ipAddress, user.id);

    // Validate account status
    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException(
        `Account is ${user.status}. Please contact support.`,
      );
    }

    // Handle account lockout
    if (user.accountLocked) {
      const lockedAt = user.accountLockedAt ?? new Date();
      const lockoutExpires = new Date(
        lockedAt.getTime() + this.LOCKOUT_DURATION_MINUTES * 60 * 1000,
      );

      if (new Date() < lockoutExpires) {
        throw new UnauthorizedException(
          `Account is locked due to multiple failed login attempts. Please try again after ${lockoutExpires.toLocaleString()}.`,
        );
      }

      // Reset lock if expired
      await this.prisma.user.update({
        where: { id: user.id },
        data: { accountLocked: false, failedLoginCount: 0 },
      });
    }

    // Validate password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      await this.handleFailedLogin(user, ipAddress, userAgent);
      const attemptsLeft =
        this.MAX_FAILED_ATTEMPTS - (user.failedLoginCount ?? 0) - 1;
      throw new UnauthorizedException(
        `Invalid credentials. ${attemptsLeft} attempts remaining before account lockout.`,
      );
    }

    // Handle MFA if enabled
    if (user.twoFactorEnabled) {
      // Create temporary MFA session
      const mfaToken = await this.createMfaSession(
        user.id,
        ipAddress,
        userAgent,
      );

      await this.auditLogsService.createAuditLog({
        userId: user.id,
        action: AuditAction.LOGIN,
        description: 'MFA required after password validation',
        resource: AuditResource.AUTHENTICATION,
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });

      // Return MFA required response
      return {
        status: 'MFA_REQUIRED',
        message: 'Enter your 2FA code',
        mfaToken, // Short-lived token for MFA verification step
      };
    }

    // Create full session (password validated, no MFA or MFA passed)
    const _sghs_userId = await this.createSession(
      user.id,
      ipAddress,
      userAgent,
      request,
    );

    // Set secure HTTP-only cookie
    this.setSessionCookie(response, _sghs_userId);

    // Reset failed login attempts
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: 0,
        lastLogin: new Date(),
        lastIpAddress: ipAddress,
        lastUserAgent: userAgent,
        totalLogins: { increment: 1 },
      },
    });

    // Log successful login
    await this.auditLogsService.createAuditLog({
      userId: user.id,
      action: AuditAction.LOGIN,
      description: 'Successful login',
      resource: AuditResource.AUTHENTICATION,
      resourceId: user.id,
      ipAddress,
      userAgent,
      status: AuditStatus.SUCCESS,
    });

    await this.prisma.loginAttempt.create({
      data: { userId: user.id, email, success: true, ipAddress, userAgent },
    });

    await this.prisma.recentActivity.create({
      data: {
        userId: user.id,
        type: recentActions.LOGIN,
        description: 'User logged in successfully',
        timestamp: new Date(),
        icon: 'login',
      },
    });

    return {
      status: 'SUCCESS',
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        fullName: `${user.firstName} ${user.lastName}`,
      } as UserForLogin,
    };
  }

  /**
   * Verify MFA code and finalize login
   * @param tempToken
   * @param mfaCode
   * @param request
   */
  async verifyMfa(
    mfaToken: string,
    mfaCode: string,
    request: Request,
    response: Response,
  ): Promise<LoginResponse> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const mfaSession = await this.retrieveMfaToken(mfaToken, '');

    // IF no valid MFA session OR expired
    if (!mfaSession || mfaSession.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired MFA session');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: mfaSession.userId },
      include: {
        businessProfile: true,
      },
    });

    if (!user) throw new UnauthorizedException('Account not found');

    // Verify MFA code
    const isValid = await this.mfaService.verifyTOTP(user.id, mfaCode);
    if (!isValid) throw new UnauthorizedException('Invalid MFA code');

    // MFA passed → finalize login
    return this.finalizeLogin(user, ipAddress, userAgent, request, response);
  }

  /**
   * Finalize login after MFA verification
   */
  private async finalizeLogin(
    user: User,
    ipAddress: string,
    userAgent: string,
    request: Request,
    response: Response,
  ): Promise<LoginResponse> {
    // Reset failed attempts & update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: 0,
        lastLogin: new Date(),
        lastIpAddress: ipAddress,
        lastUserAgent: userAgent,
        totalLogins: { increment: 1 },
      },
    });

    // Generate session ID
    const _sghs_userId = await this.createSession(
      user.id,
      ipAddress,
      userAgent,
      request,
    );

    // Set secure HTTP-only cookie
    this.setSessionCookie(response, _sghs_userId);

    // Audit log
    await this.auditLogsService.createAuditLog({
      userId: user.id,
      action: AuditAction.LOGIN,
      status: AuditStatus.SUCCESS,
      ipAddress,
      userAgent,
      description: 'Successful login with MFA',
      resource: AuditResource.AUTHENTICATION,
      resourceId: user.id,
    });

    // Recent activity log
    await this.prisma.recentActivity.create({
      data: {
        userId: user.id,
        type: recentActions.LOGIN,
        description: 'User logged in successfully with MFA',
        timestamp: new Date(),
        icon: 'login',
      },
    });

    // eturn the plain refresh token, not the hash
    return {
      status: 'SUCCESS',
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        fullName: `${user.firstName} ${user.lastName}`,
      } as UserForLogin,
    };
  }

  /**
   * Get current user
   */
  async getCurrentUser(userId: string): Promise<UsersResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        businessProfile: true,
        fiatAccounts: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found or role unassigned');
    }

    const fiatAccountsRaw = await this.prisma.fiatAccount.findMany({
      where: { userId: userId },
      select: {
        accountNumber: true,
        type: true,
        accountName: true,
        currency: true,
      },
    });

    const fiatAccounts = fiatAccountsRaw.map((account) => ({
      ...account,
    }));

    return UsersMapper.toResponseDto({
      ...user,
      fiatAccounts: fiatAccounts,
    });
  }

  /**
   * =====================================
   * CREATE SESSION
   * =====================================
   */
  private async createSession(
    userId: string,
    ipAddress: string,
    userAgent: string,
    request: Request,
  ): Promise<string> {
    // Generate cryptographically secure session ID
    const _sghs_userId = this.generateSecureSessionId();
    const expiresAt = new Date(Date.now() + this.SESSION_DURATION);
    const deviceFingerprint = this.createDeviceFingerprint(request);

    // Enforce max concurrent sessions
    await this.enforceConcurrentSessionLimit(userId);

    const metadata: SessionMetadata = {
      loginMethod: 'password',
      deviceType: this.detectDeviceType(userAgent),
    };

    // Create session in database
    await this.prisma.session.create({
      data: {
        id: _sghs_userId,
        userId,
        ipAddress,
        userAgent,
        deviceFingerprint,
        expiresAt,
        lastActivityAt: new Date(),
        isActive: true,
        metadata: { ...metadata },
      },
    });

    return _sghs_userId;
  }

  /**
   * =====================================
   * LOGOUT (TERMINATE SESSION)
   * =====================================
   */
  async logout(
    _sghs_userId: string,
    response: Response,
  ): Promise<{ message: string }> {
    // Invalidate session in database
    await this.prisma.session.update({
      where: { id: _sghs_userId },
      data: {
        isActive: false,
        terminatedAt: new Date(),
        terminationReason: 'logout',
      },
    });

    // Clear cookie
    response.clearCookie('_sghs_userId', {
      httpOnly: true,
      // secure: process.env.NODE_ENV === 'production',
      secure: true,
      // sameSite: 'strict',
      sameSite: 'none',
      domain: 'sghs.so',
    });

    return { message: 'Logged out successfully' };
  }

  /**
   * =====================================
   * LOGOUT ALL SESSIONS
   * =====================================
   * Useful for "logout everywhere" feature or security incidents
   */
  async logoutAllSessions(
    userId: string,
    response: Response,
  ): Promise<{ message: string }> {
    await this.prisma.session.updateMany({
      where: { userId, isActive: true },
      data: {
        isActive: false,
        terminatedAt: new Date(),
        terminationReason: 'logout_all',
      },
    });

    response.clearCookie('_sghs_userId', {
      httpOnly: true,
      // secure: process.env.NODE_ENV === 'production',
      secure: true,
      // sameSite: 'strict',
      sameSite: 'none',
      domain: 'sghs.so',
    });

    return { message: 'All sessions terminated successfully' };
  }

  /**
   * =====================================
   * HELPER METHODS
   * =====================================
   */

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

  private setSessionCookie(response: Response, _sghs_userId: string): void {
    response.cookie('_sghs_userId', _sghs_userId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      domain: process.env.NODE_ENV === 'production' ? 'sghs.so' : 'localhost',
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

  private async handleFailedLogin(
    user: User,
    ipAddress: string,
    userAgent: string,
  ): Promise<void> {
    const failedAttempts = (user.failedLoginCount ?? 0) + 1;
    const shouldLock = failedAttempts >= this.MAX_FAILED_ATTEMPTS;

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: failedAttempts,
        accountLocked: shouldLock,
        accountLockedAt: shouldLock ? new Date() : undefined,
        lastFailedLoginAt: new Date(),
      },
    });

    await this.auditLogsService.createAuditLog({
      userId: user.id,
      action: AuditAction.LOGIN_FAILED,
      description: `Invalid password attempt (${failedAttempts}/${this.MAX_FAILED_ATTEMPTS})`,
      resource: AuditResource.AUTHENTICATION,
      resourceId: user.id,
      ipAddress,
      userAgent,
      status: AuditStatus.FAILED,
    });

    if (shouldLock) {
      this.mailService.sendAccountLockedEmail(user.email, ipAddress);
      throw new UnauthorizedException(
        'Account locked due to multiple failed login attempts. Please contact support.',
      );
    }
  }

  private async detectSuspiciousActivity(
    ipAddress: string,
    userId: string,
  ): Promise<void> {
    // Check for too many failed attempts from this IP
    const recentFailures = await this.prisma.loginAttempt.count({
      where: {
        userId,
        ipAddress,
        success: false,
        createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) }, // Last 15 minutes
      },
    });

    // If more than 5 failed attempts in 15 minutes
    if (recentFailures > 5) {
      throw new UnauthorizedException(
        'Too many failed login attempts. Please try again later.',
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

    await this.prisma.mfaSession.create({
      data: {
        token: mfaToken,
        userId: _id,
        ipAddress: _ipAddress,
        userAgent: _userAgent,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes
      },
    });

    return mfaToken;
  }

  private async retrieveMfaToken(
    mfaToken: string,
    _id: string,
  ): Promise<MfaSessionData> {
    const redisStoredMfaData: MfaSessionData | null = null; // await this.redisService.get(`mfa:${mfaToken}`);

    if (redisStoredMfaData) {
      return redisStoredMfaData;
    }

    const dbMfaData: MfaSessionData | null =
      await this.prisma.mfaSession.findFirst({
        where: { token: mfaToken, userId: _id },
      });

    if (dbMfaData) {
      return dbMfaData;
    }

    throw new UnauthorizedException('Invalid or expired MFA token');
  }

  private async invalidateMfaToken(_mfaToken: string): Promise<void> {
    // TODO: Remove MFA token from  Redis if used or storage
    // Using schedule cleanup or TTL is also an option
    // await this.redisService.del(`mfa:${mfaToken}`);
    await this.prisma.mfaSession.deleteMany({
      where: { token: _mfaToken },
    });
  }
}
