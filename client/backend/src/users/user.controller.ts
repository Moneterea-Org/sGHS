import {
  Controller,
  Get,
  Body,
  UseGuards,
  Req,
  Patch,
  BadRequestException,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { type Request } from 'express';
import {
  ChangePasswordDto,
  ResetPasswordDto,
  UsersResponseDto,
} from './dto/users.dto';
import { DocumentsService } from 'src/documents/documents.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { UsersService } from './user.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { CurrentUserId } from 'src/common/decorators/current-user.decorator';

@ApiTags('users')
@Controller('users')
@ApiBearerAuth()
export class UsersController {
  constructor(
    private readonly userService: UsersService,
    private readonly documentsService: DocumentsService,
  ) {}

  // Get authenticated user's account // DEPENDS ON AUTH TOKEN
  // GET /users/account
  @Get('account')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: "Get the authenticated user's account information" })
  @ApiResponse({
    status: 200,
    description: 'User account retrieved successfully',
    type: UsersResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserAccount(
    @CurrentUserId() userId: string,
  ): Promise<UsersResponseDto> {
    return await this.userService.getUserAccount(userId);
  }

  // Update user profile image // DEPENDS ON AUTH TOKEN
  // PATCH /users/account-image
  @Patch('account-image')
  @UseGuards(SessionAuthGuard, PermissionsGuard)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: "Update the authenticated user's account image" })
  @ApiResponse({
    status: 200,
    description: 'Account image successfully updated',
    type: UsersResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - invalid file' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updateProfileImage(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ): Promise<{
    message: string;
    imageUrl: string;
    imageData: {
      publicId: string;
      format: string;
      width: number;
      height: number;
      bytes: number;
    };
  }> {
    // First delete existing account image if any
    const user = await this.userService.findOne(userId);
    if (user.accountPicture && user.accountPicture.publicId) {
      await this.documentsService.deleteCloudinaryImage(
        user.accountPicture.publicId,
      );
    }

    // Pass the uploaded file to the service, which will handle the upload
    return this.userService.updateProfileImage(userId, file, req);
  }

  // Change user password // DEPENDS ON AUTH TOKEN
  // PATCH /users/password
  @Patch('password')
  @UseGuards(SessionAuthGuard, PermissionsGuard)
  @HttpCode(204)
  @ApiOperation({ summary: "Change the authenticated user's password" })
  @ApiResponse({ status: 204, description: 'Password successfully changed' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async changePassword(
    @Body() changePasswordDto: ChangePasswordDto,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ): Promise<{ message: string }> {
    return await this.userService.changePassword(
      userId,
      changePasswordDto,
      req,
    );
  }

  // Users endpoint to reset their passwords // DEPENDS ON AUTH TOKEN
  // POST /users/request-password-reset
  @Post('request-password-reset')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request password reset email' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'user@example.com' },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Password reset email sent if user exists',
  })
  @ApiResponse({ status: 400, description: 'Invalid email format' })
  async requestPasswordReset(
    @Body('email') email: string,
    @Req() request: Request,
  ): Promise<{ message: string }> {
    if (!email) {
      throw new BadRequestException('Email is required');
    }

    await this.userService.requestPasswordReset(email, request);

    return {
      message:
        'If an account exists with this email, a password reset link has been sent',
    };
  }

  // GET /Get user balances
  @Get('balances')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get user balances' })
  @ApiResponse({
    status: 200,
    description: 'User balances retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        availableBalance: { type: 'number', example: 1000.5 },
        pendingBalance: { type: 'number', example: 150.75 },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserBalances(@CurrentUserId() userId: string) {
    const balances = await this.userService.getUserBalances(userId);

    return balances;
  }

  // Reset Password with Token - NO AUTH REQUIRED
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password using token from email' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        token: { type: 'string', example: 'abc123...' },
        newPassword: { type: 'string', example: 'NewSecurePass123!@#' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Password successfully reset' })
  @ApiResponse({ status: 400, description: 'Invalid or expired token' })
  async resetPassword(
    @Body() resetPasswordDto: ResetPasswordDto,
    @Req() request: Request,
  ): Promise<{ message: string }> {
    await this.userService.resetPassword(
      resetPasswordDto.token,
      resetPasswordDto.newPassword,
      request,
    );

    return {
      message:
        'Password reset successfully. You can now login with your new password.',
    };
  }

  // Get user transaction limits
  @Get('transaction-limits')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get user transaction limits' })
  @ApiResponse({
    status: 200,
    description: 'User transaction limits',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserTransactionLimits(@CurrentUserId() userId: string) {
    const limits = await this.userService.getUserTransactionLimits(userId);
    return limits;
  }
}
