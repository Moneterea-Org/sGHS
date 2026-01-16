import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { FiatAccountService } from './fiat-account.service';
import { FiatAccountType } from '@prisma/client';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { type Request } from 'express';
import { CurrentUserId } from 'src/common/decorators/current-user.decorator';
import {
  CreateFiatAccountDto,
  UpdateFiatAccountDto,
  VerifyFiatAccountDto,
} from './dto/create-fiat-account.dto';

@ApiTags('Fiat Accounts')
@Controller('fiat-accounts')
@UseGuards(SessionAuthGuard)
@ApiBearerAuth()
export class FiatAccountController {
  constructor(private readonly fiatAccountService: FiatAccountService) {}

  // GET /fiat-accounts/banks
  @Get('/banks')
  @ApiOperation({ summary: 'Get supported banks' })
  getSupportedBanks() {
    return this.fiatAccountService.getSupportedBanks();
  }

  // Get supported MoMo providers
  // GET /fiat-accounts/providers/momo
  @Get('providers/momo')
  @ApiOperation({ summary: 'Get supported MoMo providers' })
  getSupportedMoMoProviders() {
    return this.fiatAccountService.getSupportedMoMoProviders();
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Allow-list a new fiat account' })
  @ApiResponse({
    status: 201,
    description: 'Account allow-listed successfully',
  })
  async createAccount(
    @Body() createDto: CreateFiatAccountDto,
    @CurrentUserId() userId: string,
    @Req() request: Request,
  ) {
    return this.fiatAccountService.createFiatAccount(
      userId,
      createDto,
      request,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all fiat accounts' })
  @ApiQuery({ name: 'type', required: false, enum: FiatAccountType })
  async getAccounts(
    @CurrentUserId() userId: string,
    @Query('type') type?: FiatAccountType,
  ) {
    return this.fiatAccountService.getUserAccounts(userId, type);
  }

  // Get default account by type
  // GET /fiat-accounts/default/:type
  @Get('default/:type')
  @ApiOperation({ summary: 'Get default account by type' })
  @ApiParam({ name: 'type', enum: FiatAccountType })
  async getDefaultAccount(
    @Param('type') type: FiatAccountType,
    @CurrentUserId() userId: string,
  ) {
    return this.fiatAccountService.getDefaultAccount(userId, type);
  }

  @Post('verify/:fiatAccountId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify fiat account ownership',
    description: 'Submit signed message to verify you own the fiat account',
  })
  @ApiResponse({
    status: 200,
    description: 'Fiat account verified successfully',
  })
  @ApiResponse({ status: 400, description: 'Signature verification failed' })
  @ApiParam({ name: 'fiatAccountId', description: 'Fiat Account ID' })
  @ApiBody({ type: VerifyFiatAccountDto })
  async verifyFiatAccount(
    @CurrentUserId() userId: string,
    @Param('fiatAccountId') fiatAccountId: string,
    @Body() verifyFiatAccountDto: VerifyFiatAccountDto,
    @Req() request: Request,
  ) {
    return this.fiatAccountService.verifyWalletOwnership(
      userId,
      fiatAccountId,
      verifyFiatAccountDto.verificationCode,
      request,
    );
  }

  @Post(':fiatAccountId/resend-verification')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Resend verification code',
    description:
      'Resend verification code to email for unverified fiat account',
  })
  @ApiResponse({
    status: 200,
    description: 'Verification code resent successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Account already verified or not found',
  })
  @ApiResponse({
    status: 429,
    description: 'Too many requests - please wait before requesting again',
  })
  @ApiParam({ name: 'fiatAccountId', description: 'Fiat Account ID' })
  async resendVerificationCode(
    @CurrentUserId() userId: string,
    @Param('fiatAccountId') fiatAccountId: string,
    @Req() request: Request,
  ) {
    return this.fiatAccountService.resendVerificationCode(
      userId,
      fiatAccountId,
      request,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get account details' })
  async getAccount(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.fiatAccountService.getAccountById(id, userId);
  }

  @Get(':id/transactions')
  @ApiOperation({ summary: 'Get account transaction history' })
  async getAccountTransactions(
    @Param('id') id: string,
    @CurrentUserId() userId: string,
  ) {
    return this.fiatAccountService.getAccountTransactions(id, userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update account details' })
  async updateAccount(
    @Param('id') id: string,
    @Body() updateDto: UpdateFiatAccountDto,
    @CurrentUserId() userId: string,
    @Req() request: Request,
  ) {
    return this.fiatAccountService.updateAccount(
      id,
      userId,
      updateDto,
      request,
    );
  }

  @Patch(':id/set-default')
  @ApiOperation({ summary: 'Set as default account' })
  async setDefault(
    @Param('id') id: string,
    @CurrentUserId() userId: string,
    @Req() request: Request,
  ) {
    return this.fiatAccountService.setDefaultAccount(id, userId, request);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete account' })
  async deleteAccount(
    @Param('id') id: string,
    @CurrentUserId() userId: string,
    @Req() request: Request,
  ) {
    return this.fiatAccountService.deleteAccount(id, userId, request);
  }
}
