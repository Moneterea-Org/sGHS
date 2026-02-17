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
  Delete,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { SignupDto, VerifyAccountDto } from './dto';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Initiate user sign up // DOES NOT REQUIRE AUTH
  // POST /auth/signup
  @Post('signup')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sign up a new user' })
  @ApiResponse({
    status: 200,
    description: 'User sign up successfully, verification email sent',
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 409, description: 'Conflict - email already exists' })
  async signup(@Body() dto: SignupDto, @Req() request: Request) {
    return this.authService.signup(dto, request);
  }

  // Login // DOES NOT REQUIRE AUTH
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
    const result = await this.authService.login(
      email,
      password,
      request,
      response,
    );

    // Handle both LoginResponse and MfaRequiredResponse
    if ('user' in result) {
      // Return only user data (no tokens in body)
      return {
        user: result.user,
      };
    } else {
      // Handle MFA required response
      return result;
    }
  }

  // Verify user token // DOES NOT REQUIRE AUTH
  // POST /auth/verify-account
  @Post('verify-account')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify user registration token' })
  @ApiResponse({
    status: 200,
    description: 'Token verified successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid or expired token',
  })
  async verifyAccount(@Body() dto: VerifyAccountDto, @Req() request: Request) {
    return this.authService.verifyAccount(dto.token, request);
  }

  // Request a new verification email // DOES NOT REQUIRE AUTH
  // POST /auth/request-verification
  @Post('request-verification')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request a new account verification email' })
  @ApiResponse({
    status: 200,
    description: 'Verification email sent successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Not found - email does not exist',
  })
  async requestVerificationEmail(
    @Body('email') email: string,
    @Req() request: Request,
  ) {
    return this.authService.requestVerificationEmail(email, request);
  }

  // Logout // REQUIRES AUTH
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
    const _sghs_userId: string | undefined = request.cookies?.[
      '_sghs_userId'
    ] as string | undefined;

    if (_sghs_userId) {
      return await this.authService.logout(_sghs_userId, response);
    }
  }

  // Logout from all devices // REQUIRES AUTH
  // DELETE /auth/logout-all
  @Delete('sessions')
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

    const userId = (request.user as { sub: string }).sub;

    return await this.authService.logoutAllSessions(userId, response);
  }

  // Validate session (lightweight) // REQUIRES AUTH
  // GET /auth/validate
  @Get('validate')
  @UseGuards(SessionAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Validate session and get minimal user data for middleware',
  })
  @ApiResponse({
    status: 200,
    description: 'Session validated, returns minimal user data',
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
    @Body('mfaToken') mfaToken: string,
    @Body('mfaCode') mfaCode: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    // Verify MFA and finalize login
    const result = await this.authService.verifyMfa(
      mfaToken,
      mfaCode,
      request,
      response,
    );

    if (result.status === 'SUCCESS')
      // Return user data only
      return { user: result.user };

    // If MFA fails or some other status, return the result directly
    return result;
  }
}
