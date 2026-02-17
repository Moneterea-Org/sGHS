import {
  Controller,
  Post,
  Get,
  Req,
  Body,
  UnauthorizedException,
  BadRequestException,
  InternalServerErrorException,
  UseGuards,
  HttpException,
} from '@nestjs/common';
import express from 'express';
// Assuming your mfaservice.service.ts exports the singleton 'mfaService'
import { mfaService } from './mfaservice.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { CurrentStaffId } from 'src/sucurity-guards/guards/decorators/current-staff.decorator';

// Apply the @Controller decorator with the base path
@Controller('auth/mfa')
export class MfaserviceController {
  // Note: For methods requiring authentication, a JwtAuthGuard (or similar)
  // must be applied to the controller or method to populate req.user.

  /**
   * Setup MFA for the current user
   * Flow Point 3: MFA Setup Endpoint (`POST /auth/mfa/setup`)
   */
  @Post('setup')
  @UseGuards(SessionAuthGuard) // Example Guard for authentication
  async setupMFA(@Req() req: express.Request) {
    // Assuming staffId is populated by an authentication guard
    const staffId = (req.user as { sub?: string })?.sub;

    if (!staffId) {
      throw new UnauthorizedException('Authentication required.');
    }

    try {
      // mfaService.enableMFA handles checking if MFA is already enabled internally
      const result = await mfaService.enableMFA(staffId);

      // We return the structured object, NestJS handles the 200 response
      return {
        message:
          'MFA setup initiated. Scan QR code and proceed to the /confirm endpoint.',
        qrCodeUrl: result.qrCode, // Adjusted key name for clarity
        secret: result.secret,
        backupCodes: result.backupCodes, // Plaintext codes must be shown only once
      };
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'message' in error &&
        (error as { message?: string }).message === 'Staff not found'
      ) {
        throw new UnauthorizedException('Staff not found or deactivated.');
      }
      // Log the error and throw a generic 500 error for security
      console.error('MFA setup error:', error);
      throw new InternalServerErrorException('Failed to initiate MFA setup.');
    }
  }

  /**
   * Verify TOTP code and complete MFA setup
   * Flow Point 4: MFA Confirm Endpoint (`POST /auth/mfa/confirm`)
   */
  @Post('confirm')
  @UseGuards(SessionAuthGuard) // Example Guard for authentication
  async verifyMFASetup(
    @Req() req: express.Request,
    @Body('token') token: string, // Extract 'token' directly from body
  ) {
    const staffId = (req.user as { sub?: string })?.sub;

    if (!staffId || !token) {
      throw new BadRequestException('MFA code is required.');
    }

    try {
      const isValid = await mfaService.verifyAndEnableMFA(staffId, token);

      if (!isValid) {
        throw new UnauthorizedException(
          'Invalid verification code. MFA not activated.',
        );
      }

      // Successful activation
      return {
        message: 'Multi-Factor Authentication enabled successfully.',
      };
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'message' in error &&
        (error as { message?: string }).message === 'MFA not initialized'
      ) {
        throw new BadRequestException(
          'MFA setup was not initiated. Please run /setup first.',
        );
      }
      console.error('MFA confirmation error:', error);
      throw new InternalServerErrorException('Failed to complete MFA setup.');
    }
  }

  /**
   * Get backup codes status
   */
  @Get('backup-codes/status')
  // @UseGuards(JwtAuthGuard)
  async getBackupCodesStatus(@Req() req: express.Request) {
    const staffId = (req.user as { sub?: string })?.sub;

    if (!staffId) {
      throw new UnauthorizedException('Authentication required.');
    }

    try {
      const remaining = await mfaService.getRemainingBackupCodesCount(staffId);

      return {
        remaining,
        total: 10,
        message: `You have ${remaining} backup codes remaining.`,
      };
    } catch (error) {
      console.error('Backup codes status error:', error);
      throw new InternalServerErrorException(
        'Failed to retrieve backup code status.',
      );
    }
  }

  /**
   * Regenerate backup codes
   */
  @Post('backup-codes/regenerate')
  // @UseGuards(JwtAuthGuard)
  async regenerateBackupCodes(
    @Req() req: express.Request,
    @Body('token') token: string,
  ) {
    const staffId = (req.user as { sub?: string })?.sub;

    if (!staffId || !token) {
      throw new BadRequestException('MFA code is required for regeneration.');
    }

    try {
      // 1. Verify user identity with current TOTP
      const isValid = await mfaService.verifyTOTP(staffId, token);

      if (!isValid) {
        throw new UnauthorizedException(
          'Invalid MFA code. Cannot regenerate backup codes.',
        );
      }

      // 2. Regenerate
      const newCodes = await mfaService.regenerateBackupCodes(staffId);

      return {
        message:
          'Backup codes regenerated successfully. Please save them immediately.',
        backupCodes: newCodes,
      };
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'message' in error &&
        (error as { message?: string }).message === 'MFA not enabled'
      ) {
        throw new BadRequestException(
          'MFA must be enabled to regenerate backup codes.',
        );
      }
      console.error('Regenerate backup codes error:', error);
      throw new InternalServerErrorException(
        'Failed to regenerate backup codes.',
      );
    }
  }

  /**
   * Verify MFA during login (This method is ONLY useful if the full Auth flow is not used,
   * but is kept here for completeness of the original controller's methods).
   */
  @Post('verify')
  async verifyMFALogin(
    @Body('staffId') staffId: string,
    @Body('code') code: string,
  ) {
    if (!staffId || !code) {
      throw new BadRequestException('Staff ID and MFA code are required.');
    }

    // Try both TOTP and backup code
    const isValid = await mfaService.verifyMFA(staffId, code);

    if (!isValid) {
      throw new UnauthorizedException('Invalid MFA code or backup code.');
    }

    // In a full implementation, you would move the token generation logic
    // from AuthService.verifyMfa here.
    return {
      message: 'MFA verified successfully. Proceed to generate full tokens.',
    };
  }

  /**
   * Disable MFA for the current user
   * Flow Point 7: Disable MFA Endpoint (`POST /auth/mfa/disable`)
   */
  @Post('disable')
  @UseGuards(SessionAuthGuard) // Example Guard for authentication
  async disableMFA(
    @Req() req: express.Request,
    @Body('token') token: string,
    @CurrentStaffId() staffId: string,
  ) {
    if (!staffId || !token) {
      throw new BadRequestException('MFA code is required to disable MFA.');
    }

    try {
      const isValid = await mfaService.verifyTOTP(staffId, token);

      if (!isValid) {
        throw new UnauthorizedException(
          'Invalid MFA code. Cannot disable MFA.',
        );
      }

      await mfaService.disableMFA(staffId);

      return {
        message: 'Multi-Factor Authentication has been disabled successfully.',
      };
    } catch (error) {
      // Re-throw known HTTP exceptions directly
      if (error instanceof HttpException) {
        throw error;
      }

      // Handle specific known error messages
      if (
        typeof error === 'object' &&
        error !== null &&
        'message' in error &&
        (error as { message?: string }).message === 'MFA not enabled'
      ) {
        throw new BadRequestException('MFA is not enabled on this account.');
      }

      console.error('Disable MFA error:', error);
      throw new InternalServerErrorException('Failed to disable MFA.');
    }
  }
}
