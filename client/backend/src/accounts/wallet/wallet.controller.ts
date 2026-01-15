import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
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
  ApiBody,
} from '@nestjs/swagger';
import { WalletService } from './wallet.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { CurrentUserId } from 'src/common/decorators/current-user.decorator';
import express from 'express';
import {
  LinkWalletDto,
  SetPreferredChainDto,
  VerifyWalletDto,
} from './dto/send-transaction.dto';

@ApiTags('Wallet')
@Controller('wallet')
@UseGuards(SessionAuthGuard)
@ApiBearerAuth()
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  // ==========================================
  // WALLET LINKING & VERIFICATION
  // ==========================================

  @Post('link')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Link your existing wallet address',
    description: 'Add your MetaMask/TrustWallet address to receive sGHS',
  })
  @ApiResponse({
    status: 201,
    description: 'Wallet linked successfully. Verification required.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid address or wallet already linked',
  })
  @ApiBody({ type: LinkWalletDto })
  async linkWallet(
    @CurrentUserId() userId: string,
    @Body() linkWalletDto: LinkWalletDto,
    @Req() request: express.Request,
  ) {
    return this.walletService.linkWallet(userId, linkWalletDto, request);
  }

  @Post('verify/:walletId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify wallet ownership',
    description: 'Submit signed message to verify you own the wallet',
  })
  @ApiResponse({ status: 200, description: 'Wallet verified successfully' })
  @ApiResponse({ status: 400, description: 'Signature verification failed' })
  @ApiParam({ name: 'walletId', description: 'Wallet ID' })
  @ApiBody({ type: VerifyWalletDto })
  async verifyWallet(
    @CurrentUserId() userId: string,
    @Param('walletId') walletId: string,
    @Body() verifyWalletDto: VerifyWalletDto,
    @Req() request: express.Request,
  ) {
    return this.walletService.verifyWalletOwnership(
      userId,
      walletId,
      verifyWalletDto.verificationToken,
      request,
    );
  }

  @Post(':walletId/resend-verification')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Resend verification code',
    description: 'Resend verification code to email for unverified wallet',
  })
  @ApiResponse({
    status: 200,
    description: 'Verification code resent successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Wallet already verified or not found',
  })
  @ApiResponse({
    status: 429,
    description: 'Too many requests - please wait before requesting again',
  })
  @ApiParam({ name: 'walletId', description: 'Wallet ID' })
  async resendVerificationCode(
    @CurrentUserId() userId: string,
    @Param('walletId') walletId: string,
    @Req() request: express.Request,
  ) {
    return this.walletService.resendVerificationCode(
      userId,
      walletId,
      request,
    );
  }

  // ==========================================
  // WALLET MANAGEMENT
  // ==========================================

  @Get()
  @ApiOperation({
    summary: 'Get all your linked wallets',
    description: 'Returns all active wallets linked to your account',
  })
  @ApiResponse({ status: 200, description: 'List of wallets' })
  async getUserWallets(@CurrentUserId() userId: string) {
    return this.walletService.getUserWallets(userId);
  }

  @Get(':walletId')
  @ApiOperation({ summary: 'Get specific wallet details' })
  @ApiResponse({ status: 200, description: 'Wallet details' })
  @ApiResponse({ status: 404, description: 'Wallet not found' })
  @ApiParam({ name: 'walletId', description: 'Wallet ID' })
  async getWalletById(
    @CurrentUserId() userId: string,
    @Param('walletId') walletId: string,
  ) {
    return this.walletService.getWalletById(userId, walletId);
  }

  @Patch(':walletId/default')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Set wallet as default',
    description: 'Set this wallet as your primary wallet for receiving sGHS',
  })
  @ApiResponse({ status: 200, description: 'Default wallet updated' })
  @ApiParam({ name: 'walletId', description: 'Wallet ID' })
  async setDefaultWallet(
    @CurrentUserId() userId: string,
    @Param('walletId') walletId: string,
    @Req() request: express.Request,
  ) {
    return this.walletService.setDefaultWallet(userId, walletId, request);
  }

  @Patch(':walletId/primary-chain')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Set preferred chain for wallet',
    description:
      'Choose which blockchain to use by default when minting sGHS to this wallet',
  })
  @ApiResponse({ status: 200, description: 'Preferred chain updated' })
  @ApiParam({ name: 'walletId', description: 'Wallet ID' })
  @ApiBody({ type: SetPreferredChainDto })
  async setPreferredChain(
    @CurrentUserId() userId: string,
    @Param('walletId') walletId: string,
    @Body() setPreferredChainDto: SetPreferredChainDto,
    @Req() request: express.Request,
  ) {
    return this.walletService.setPreferredChain(
      userId,
      walletId,
      setPreferredChainDto,
      request,
    );
  }

  @Delete(':walletId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete wallet',
    description:
      'Remove wallet from your account (cannot delete if pending transactions exist)',
  })
  @ApiResponse({ status: 200, description: 'Wallet deleted successfully' })
  @ApiResponse({
    status: 400,
    description: 'Cannot delete wallet with pending transactions',
  })
  @ApiParam({ name: 'walletId', description: 'Wallet ID' })
  async deleteWallet(
    @CurrentUserId() userId: string,
    @Param('walletId') walletId: string,
    @Req() request: express.Request,
  ) {
    return this.walletService.deleteWallet(userId, walletId, request);
  }
}
