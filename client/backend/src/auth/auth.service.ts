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
import { BusinessType, User, KycTier } from '@prisma/client';

@Injectable()
export class AuthService {
  // Security constants (can be made dynamic via environment variables)
  private readonly MAX_FAILED_ATTEMPTS =
    parseInt(process.env.MAX_FAILED_ATTEMPTS || '5', 10) || 5;
  private readonly LOCKOUT_DURATION_MINUTES =
    parseInt(process.env.LOCKOUT_DURATION_MINUTES || '30', 10) || 30;
  private readonly MAX_SESSIONS_PER_USER =
    parseInt(process.env.MAX_SESSIONS_PER_USER || '5', 10) || 5;
  private readonly SESSION_DURATION = 1000 * 60 * 15; // 15 minutes

  // MFA rate limiting constants
  private readonly MAX_MFA_ATTEMPTS = 5;
  private readonly MFA_ATTEMPT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

  // Login rate limiting constants
  private readonly MAX_LOGIN_ATTEMPTS_PER_IP = 10;
  private readonly LOGIN_ATTEMPT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

  // Rate limiting tracking (in-memory, consider Redis for production)
  private loginAttempts = new Map<
    string,
    { attempts: number; firstAttempt: Date }
  >();
  private mfaSessionAttempts = new Map<
    string,
    { attempts: number; firstAttempt: Date }
  >();

  // Centralized error messages (prevents information leakage)
  private readonly ERROR_MESSAGES = {
    INVALID_CREDENTIALS: 'Invalid credentials',
    ACCOUNT_LOCKED: 'Account is temporarily locked. Please try again later.',
    ACCOUNT_INACTIVE: 'Account is inactive. Please contact support.',
    MFA_INVALID: 'Invalid authentication code. Please try again.',
    MFA_SESSION_EXPIRED: 'Authentication session expired. Please log in again.',
    MFA_TOO_MANY_ATTEMPTS:
      'Too many failed authentication attempts. Please try again later.',
    SUSPICIOUS_ACTIVITY:
      'Suspicious activity detected. Please try again later or contact support.',
    RATE_LIMIT_EXCEEDED: 'Too many login attempts. Please try again later.',
  } as const;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly auditLogsService: AuditLogsService,
    private readonly mfaService: MFAService,
    private readonly documentsService: DocumentsService,
  ) {
    // Clean up expired rate limit entries periodically
    setInterval(() => {
      this.cleanupExpiredRateLimits();
    }, 60 * 1000); // Every minute
  }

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
      // Ensure TIER_1 exists in kyc_tier_limits before creating user
      // This is required because User.kycTier has a foreign key constraint
      const defaultTier: KycTier = 'TIER_1';
      const existingTier = await tx.kycTierLimit.findFirst({
        where: { tier: defaultTier },
      });

      if (!existingTier) {
        // Create default TIER_1 with minimal limits if it doesn't exist
        await tx.kycTierLimit.create({
          data: {
            tier: defaultTier,
            singleMint: 0,
            dailyMint: 0,
            monthlyMint: 0,
            singleRedemption: 0,
            dailyRedemption: 0,
            monthlyRedemption: 0,
            minimumDeposit: 0,
            isActive: true,
          },
        });
      }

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

    // 1. Check rate limiting (BEFORE any other checks)
    this.checkLoginRateLimit(ipAddress);

    // 2. Track login attempt (all attempts)
    this.trackLoginAttempt(ipAddress, false);

    // 3. Check for suspicious activity (BEFORE finding user - prevents email enumeration)
    await this.detectSuspiciousActivity(ipAddress, null);

    // 4. Find active user
    const user = await this.prisma.user.findFirst({
      where: { email, deactivatedAt: null },
      include: {
        businessProfile: true,
      },
    });

    if (!user) {
      // Record failed attempt
      await this.prisma.loginAttempt.create({
        data: { email, success: false, ipAddress, userAgent },
      });

      await this.auditLogsService.createAuditLog({
        action: AuditAction.LOGIN_FAILED,
        description: 'Failed login attempt',
        resource: AuditResource.AUTHENTICATION,
        resourceId: email,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });
      throw new UnauthorizedException(this.ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    // 5. Validate account status (BEFORE password verification)
    if (user.status !== 'ACTIVE') {
      await this.prisma.loginAttempt.create({
        data: { userId: user.id, email, success: false, ipAddress, userAgent },
      });
      throw new UnauthorizedException(this.ERROR_MESSAGES.ACCOUNT_INACTIVE);
    }

    // 6. Handle account lockout (BEFORE password verification)
    if (user.accountLocked) {
      // Use lastFailedLoginAt as fallback if accountLockedAt is null
      const lockedAt =
        user.accountLockedAt ||
        user.lastFailedLoginAt ||
        new Date(Date.now() - this.LOCKOUT_DURATION_MINUTES * 60 * 1000);
      const lockoutExpires = new Date(
        lockedAt.getTime() + this.LOCKOUT_DURATION_MINUTES * 60 * 1000,
      );

      if (new Date() < lockoutExpires) {
        await this.prisma.loginAttempt.create({
          data: {
            userId: user.id,
            email,
            success: false,
            ipAddress,
            userAgent,
          },
        });
        throw new UnauthorizedException(this.ERROR_MESSAGES.ACCOUNT_LOCKED);
      }

      // Reset lock if expired
      await this.prisma.user.update({
        where: { id: user.id },
        data: { accountLocked: false, failedLoginCount: 0 },
      });
    }

    // 7. NOW verify password (after all account checks)
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      await this.handleFailedLogin(user, ipAddress, userAgent);
      await this.prisma.loginAttempt.create({
        data: { userId: user.id, email, success: false, ipAddress, userAgent },
      });
      throw new UnauthorizedException(this.ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    // 8. Password valid - reset failed attempts
    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0 },
    });

    // 9. Handle MFA if enabled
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
        mfaToken,
      };
    }

    // 10. Complete login (no MFA or MFA passed)
    return this.completeLogin(user, ipAddress, userAgent, request, response);
  }

  /**
   * Verify MFA code and finalize login
   * @param mfaToken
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

    // 1. Check MFA rate limiting (BEFORE retrieving session)
    const rateLimitCheck = this.checkMfaRateLimit(mfaToken);
    if (!rateLimitCheck.allowed) {
      // Log suspicious activity
      try {
        await this.auditLogsService.createAuditLog({
          action: AuditAction.SUSPICIOUS_ACTIVITY,
          description: `Too many MFA verification attempts for session: ${mfaToken.substring(0, 8)}...`,
          resource: AuditResource.AUTHENTICATION,
          resourceId: mfaToken,
          ipAddress,
          userAgent: userAgent || 'unknown',
          status: AuditStatus.FAILED,
        });
      } catch (error) {
        console.error('Failed to log MFA rate limit violation:', error);
      }
      throw new UnauthorizedException(
        this.ERROR_MESSAGES.MFA_TOO_MANY_ATTEMPTS,
      );
    }

    // 2. Retrieve MFA session
    const mfaSession = await this.retrieveMfaToken(mfaToken, '');

    // 3. Check expiry (first check)
    if (!mfaSession || mfaSession.expiresAt < new Date()) {
      // Clean up expired session
      await this.invalidateMfaToken(mfaToken);
      throw new UnauthorizedException(this.ERROR_MESSAGES.MFA_SESSION_EXPIRED);
    }

    // 4. Get user
    const user = await this.prisma.user.findUnique({
      where: { id: mfaSession.userId },
      include: {
        businessProfile: true,
      },
    });

    if (!user) {
      await this.invalidateMfaToken(mfaToken);
      throw new UnauthorizedException(this.ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    // 5. Verify MFA code
    const isValid = await this.mfaService.verifyTOTP(user.id, mfaCode);
    if (!isValid) {
      // Record failed attempt
      this.recordMfaAttempt(mfaToken, false);

      // Log failed MFA attempt
      try {
        await this.auditLogsService.createAuditLog({
          userId: user.id,
          action: AuditAction.LOGIN_FAILED,
          description: 'Invalid MFA code provided',
          resource: AuditResource.AUTHENTICATION,
          resourceId: user.id,
          ipAddress,
          userAgent: userAgent || 'unknown',
          status: AuditStatus.FAILED,
        });
      } catch (error) {
        console.error('Failed to log MFA failure:', error);
      }

      throw new UnauthorizedException(this.ERROR_MESSAGES.MFA_INVALID);
    }

    // 6. Double-check expiry (prevent TOCTOU)
    if (mfaSession.expiresAt < new Date()) {
      await this.invalidateMfaToken(mfaToken);
      throw new UnauthorizedException(this.ERROR_MESSAGES.MFA_SESSION_EXPIRED);
    }

    // 7. Record successful attempt and clean up session
    this.recordMfaAttempt(mfaToken, true);
    await this.invalidateMfaToken(mfaToken);

    // 8. MFA passed → finalize login
    return this.finalizeLogin(user, ipAddress, userAgent, request, response);
  }

  /**
   * Complete login process (create session, set cookie, audit log)
   * Used for both regular login and MFA login
   */
  private async completeLogin(
    user: User,
    ipAddress: string,
    userAgent: string,
    request: Request,
    response: Response,
  ): Promise<LoginResponse> {
    // Create session
    const _sghs_userId = await this.createSession(
      user.id,
      ipAddress,
      userAgent,
      request,
    );

    // Set secure HTTP-only cookie
    this.setSessionCookie(response, _sghs_userId);

    // Reset failed login attempts and update last login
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

    // Record successful login attempt
    await this.prisma.loginAttempt.create({
      data: {
        userId: user.id,
        email: user.email,
        success: true,
        ipAddress,
        userAgent,
      },
    });

    // Track successful login attempt
    this.trackLoginAttempt(ipAddress, true);

    // Audit logging
    try {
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

      // Create recent activity
      await this.prisma.recentActivity.create({
        data: {
          userId: user.id,
          type: recentActions.LOGIN,
          description: 'User logged in successfully',
          timestamp: new Date(),
          icon: 'login',
        },
      });
    } catch (error) {
      console.error('Audit log or recent activity creation failed:', error);
    }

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
   * Finalize login after MFA verification (calls completeLogin)
   */
  private async finalizeLogin(
    user: User,
    ipAddress: string,
    userAgent: string,
    request: Request,
    response: Response,
  ): Promise<LoginResponse> {
    // Use completeLogin for consistency
    const result = await this.completeLogin(
      user,
      ipAddress,
      userAgent,
      request,
      response,
    );

    // Update audit log description for MFA
    try {
      await this.auditLogsService.createAuditLog({
        userId: user.id,
        action: AuditAction.LOGIN,
        description: 'Successful login with MFA',
        resource: AuditResource.AUTHENTICATION,
        resourceId: user.id,
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });
    } catch (error) {
      console.error('Failed to log MFA login:', error);
    }

    return result;
  }

  /**
   * Get current user
   */
  /**
   * Lightweight session validation for middleware
   * Returns only essential user data needed for route guards
   */
  async validateSession(userId: string): Promise<{
    id: string;
    email: string;
    fullName: string | null;
    emailVerified: boolean;
    kycStatus: string;
    accountType: string;
    mfaEnabled: boolean;
  }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        businessName: true,
        emailVerified: true,
        kycStatus: true,
        type: true,
        twoFactorEnabled: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const fullName = [user.firstName, user.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();

    return {
      id: user.id,
      email: user.email,
      fullName: fullName || user.businessName || null,
      emailVerified: user.emailVerified,
      kycStatus: user.kycStatus,
      accountType: user.type,
      mfaEnabled: user.twoFactorEnabled,
    };
  }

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
    // response.cookie('_sghs_userId', _sghs_userId, {
    //   httpOnly: true,
    //   secure: process.env.NODE_ENV === 'production',
    //   sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    //   domain: process.env.NODE_ENV === 'production' ? 'sghs.so' : 'localhost',
    //   maxAge: 12 * 60 * 60 * 1000, // 12 hours - matches ABSOLUTE_TIMEOUT in session management
    //   path: '/',
    // });

    response.cookie('_sghs_userId', _sghs_userId, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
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

  /**
   * Handle failed login attempt with atomic update (prevents race conditions)
   */
  private async handleFailedLogin(
    user: User,
    ipAddress: string,
    userAgent: string,
  ): Promise<void> {
    // Atomic increment of failed attempts (prevents race conditions)
    const result = await this.prisma.user.update({
      where: {
        id: user.id,
        accountLocked: false, // Only update if not already locked
      },
      data: {
        failedLoginCount: { increment: 1 },
        lastFailedLoginAt: new Date(),
      },
      select: {
        id: true,
        failedLoginCount: true,
        email: true,
        firstName: true,
        accountLocked: true,
      },
    });

    // If update succeeded (account wasn't locked), check if we should lock now
    if (result && result.failedLoginCount >= this.MAX_FAILED_ATTEMPTS) {
      // Lock the account atomically
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          accountLocked: true,
          accountLockedAt: new Date(),
        },
      });

      // Send lockout email
      void this.mailService.sendAccountLockedEmail(user.email, ipAddress);
    }

    // Log failed attempt
    try {
      await this.auditLogsService.createAuditLog({
        userId: user.id,
        action: AuditAction.LOGIN_FAILED,
        description: `Invalid password attempt (${result?.failedLoginCount || 'unknown'}/${this.MAX_FAILED_ATTEMPTS})`,
        resource: AuditResource.AUTHENTICATION,
        resourceId: user.id,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });
    } catch (error) {
      console.error('Audit log creation failed:', error);
    }

    // If account is now locked, throw appropriate error
    if (result && result.failedLoginCount >= this.MAX_FAILED_ATTEMPTS) {
      throw new UnauthorizedException(this.ERROR_MESSAGES.ACCOUNT_LOCKED);
    }
  }

  /**
   * Detect suspicious activity (works with or without userId)
   */
  private async detectSuspiciousActivity(
    ipAddress: string,
    userId: string | null,
  ): Promise<void> {
    // Check for too many failed attempts from this IP (all attempts, not just for specific user)
    const recentFailures = await this.prisma.loginAttempt.count({
      where: {
        ipAddress,
        success: false,
        createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) }, // Last 15 minutes
        ...(userId ? { userId } : {}), // If userId provided, filter by it
      },
    });

    // If more than 5 failed attempts in 15 minutes
    if (recentFailures > 5) {
      try {
        await this.auditLogsService.createAuditLog({
          userId: userId || undefined,
          action: AuditAction.SUSPICIOUS_ACTIVITY,
          description: `Multiple failed login attempts detected from IP: ${ipAddress}`,
          resource: AuditResource.AUTHENTICATION,
          resourceId: userId || ipAddress,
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
    // TODO: Remove MFA token from Redis if used or storage
    // Using schedule cleanup or TTL is also an option
    // await this.redisService.del(`mfa:${mfaToken}`);
    await this.prisma.mfaSession.deleteMany({
      where: { token: _mfaToken },
    });
  }

  /**
   * Check login rate limiting
   */
  private checkLoginRateLimit(ipAddress: string): void {
    const attempts = this.loginAttempts.get(ipAddress);
    const now = Date.now();
    const windowStart = now - this.LOGIN_ATTEMPT_WINDOW_MS;

    if (attempts) {
      // Clean up old attempts
      if (attempts.firstAttempt.getTime() < windowStart) {
        this.loginAttempts.delete(ipAddress);
        return; // Window expired, allow attempt
      }

      // Check if exceeded max attempts
      if (attempts.attempts >= this.MAX_LOGIN_ATTEMPTS_PER_IP) {
        throw new UnauthorizedException(
          this.ERROR_MESSAGES.RATE_LIMIT_EXCEEDED,
        );
      }
    }
  }

  /**
   * Track login attempt (success or failure)
   */
  private trackLoginAttempt(ipAddress: string, success: boolean): void {
    if (success) {
      // Clear attempts on success
      this.loginAttempts.delete(ipAddress);
      return;
    }

    // Record failed attempt
    const existing = this.loginAttempts.get(ipAddress);
    if (existing) {
      existing.attempts += 1;
    } else {
      this.loginAttempts.set(ipAddress, {
        attempts: 1,
        firstAttempt: new Date(),
      });
    }
  }

  /**
   * Check MFA rate limiting for a session token
   */
  private checkMfaRateLimit(mfaToken: string): { allowed: boolean } {
    const attempts = this.mfaSessionAttempts.get(mfaToken);

    if (!attempts) {
      return { allowed: true };
    }

    const now = Date.now();
    const windowStart = now - this.MFA_ATTEMPT_WINDOW_MS;

    // Clean up old attempts outside the window
    if (attempts.firstAttempt.getTime() < windowStart) {
      this.mfaSessionAttempts.delete(mfaToken);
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
  private recordMfaAttempt(mfaToken: string, success: boolean): void {
    if (success) {
      // Clear attempts on success
      this.mfaSessionAttempts.delete(mfaToken);
      return;
    }

    // Record failed attempt
    const existing = this.mfaSessionAttempts.get(mfaToken);
    if (existing) {
      existing.attempts += 1;
    } else {
      this.mfaSessionAttempts.set(mfaToken, {
        attempts: 1,
        firstAttempt: new Date(),
      });
    }
  }

  /**
   * Clean up expired rate limit entries
   */
  private cleanupExpiredRateLimits(): void {
    const now = Date.now();

    // Clean up login attempts
    for (const [key, value] of this.loginAttempts.entries()) {
      if (now - value.firstAttempt.getTime() >= this.LOGIN_ATTEMPT_WINDOW_MS) {
        this.loginAttempts.delete(key);
      }
    }

    // Clean up MFA attempts
    for (const [key, value] of this.mfaSessionAttempts.entries()) {
      if (now - value.firstAttempt.getTime() >= this.MFA_ATTEMPT_WINDOW_MS) {
        this.mfaSessionAttempts.delete(key);
      }
    }
  }
}
