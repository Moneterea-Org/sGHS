import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { CreateStaffDto } from 'src/staff/dto/staff.dto';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from '../sucurity-guards/guards/decorators/permissions.decorator';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PERMISSIONS } from 'src/permissions/permission-registry';
import { Public } from 'src/sucurity-guards/guards/decorators/public.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Initiate new staff member // staff.create
  // POST /auth/initiate-staff
  @Post('initiate')
  @Permissions(PERMISSIONS.STAFF_CREATE)
  @UseGuards(SessionAuthGuard, PermissionsGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initiate new staff member registration' })
  @ApiResponse({
    status: 200,
    description: 'Staff member initiation successful, verification email sent',
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 409, description: 'Conflict - email already exists' })
  async initiateStaff(
    @Body('email') email: string,
    @Body('roleId') roleId: string,
    @Req() request: Request,
  ) {
    interface JwtUser {
      sub: string;
      [key: string]: unknown;
    }
    const user = request.user as JwtUser | undefined;
    const createdBy =
      user && typeof user.sub === 'string' ? user.sub : undefined;

    if (!createdBy || createdBy === undefined) {
      throw new UnauthorizedException('User not found');
    }
    return this.authService.initiateNewStaff(email, roleId, createdBy, request);
  }

  // Verify staff token // NO PERMISSION REQUIRED
  // POST /auth/verify-token
  @Post('verify-token')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify staff registration token' })
  @ApiResponse({
    status: 200,
    description: 'Token verified successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid or expired token',
  })
  async verifyStaff(@Body('token') token: string) {
    return this.authService.verifyStaffToken(token);
  }

  // Create staff member // NO PERMISSION REQUIRED
  // POST /auth/create
  @Post('create')
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Complete staff member registration after token verification',
  })
  @ApiResponse({
    status: 201,
    description: 'Staff member successfully created',
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  async create(@Body() dto: CreateStaffDto, @Req() request: Request) {
    return this.authService.create(dto, request);
  }

  // Login // NO PERMISSION REQUIRED
  // POST /auth/login
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email and password' })
  @ApiResponse({
    status: 200,
    description: 'Login successful, tokens set in cookies',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid credentials',
  })
  async login(
    @Body('email') email: string,
    @Body('password') password: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    try {
      const result = await this.authService.initLogin(
        email,
        password,
        request,
        response,
      );

      // Handle successful login (tokens returned)
      if (result && result.status === 'SUCCESS' && result.staff) {
        // Return only staff data
        return { staff: result.staff };
      }

      // Return MFA or other status directly
      return result;
    } catch (error) {
      // Log the error for debugging
      console.error('Login error:', {
        email,
        error: error instanceof Error ? error.message : String(error),
        statusCode:
          error instanceof UnauthorizedException
            ? error.getStatus()
            : undefined,
      });
      // Re-throw to let NestJS handle the response
      throw error;
    }
  }

  // Verify MFA // NO PERMISSION REQUIRED
  // POST /auth/verify-mfa
  @Post('verify-mfa')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify MFA code after initial login' })
  @ApiResponse({
    status: 200,
    description: 'MFA verified successfully, tokens set in cookies',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or expired MFA session',
  })
  async verifyMfa(
    @Body('tempToken') tempToken: string,
    @Body('mfaCode') mfaCode: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    // Verify MFA and finalize login
    const result = await this.authService.verifyMfa(
      tempToken,
      mfaCode,
      request,
      response,
    );

    // Only set cookies if login is fully successful
    if (result && result.status === 'SUCCESS' && result.staff) {
      // Return staff data only
      return { staff: result.staff };
    }

    // If MFA fails or some other status, return the result directly
    return result;
  }

  // Logout // NO PERMISSION REQUIRED
  // POST /auth/logout
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout from current device' })
  @ApiResponse({
    status: 200,
    description: 'Logged out successfully',
  })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const sessionId: string | undefined = request.cookies?.['_sghs_staffId'] as
      | string
      | undefined;

    if (sessionId) {
      await this.authService.logout(sessionId, request, response);
    } else {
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
    }

    // Clear legacy cookies if present
    response.clearCookie('accessToken');
    response.clearCookie('refreshToken');

    return { message: 'Logged out successfully' };
  }

  // Logout from all devices // REQUIRES AUTH
  // POST /auth/logout-all
  @Post('logout-all')
  @UseGuards(SessionAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout from all devices' })
  @ApiResponse({
    status: 200,
    description: 'Logged out from all devices successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async logoutAll(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    if (!request.user) {
      throw new UnauthorizedException('User not found');
    }

    const userId = request.user['sub'] as string;
    await this.authService.logoutAllDevices(userId);

    // Clear cookies
    response.clearCookie('accessToken');
    response.clearCookie('refreshToken');

    return { message: 'Logged out from all devices' };
  }

  // Get current authenticated user // REQUIRES AUTH
  // GET /auth/me
  @Get('me')
  @UseGuards(SessionAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated user details' })
  @ApiResponse({
    status: 200,
    description: 'Current user details',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async me(@Req() request: Request) {
    if (!request.user) {
      throw new UnauthorizedException('User not found');
    }
    const userId = request.user['sub'] as string;
    if (!userId) {
      throw new UnauthorizedException('Invalid user token');
    }
    return this.authService.getCurrentUser(userId);
  }

  // Validate session // REQUIRES AUTH
  // GET /auth/validate
  @Get('validate')
  @UseGuards(SessionAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Validate session and return minimal staff data' })
  @ApiResponse({
    status: 200,
    description: 'Session validated, returns minimal staff data',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async validate(@Req() request: Request) {
    if (!request.user) {
      throw new UnauthorizedException('User not found');
    }
    const userId = request.user['sub'] as string;
    if (!userId) {
      throw new UnauthorizedException('Invalid user token');
    }
    return this.authService.validateSession(userId);
  }
}
