import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { TokenBurnService } from './token-burn.service';
import { ChainConfigService } from './chain-config.service';
import { WalletSetupService } from './wallet-setup.service';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { CurrentStaffId } from 'src/sucurity-guards/guards/decorators/current-staff.decorator';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PERMISSIONS } from 'src/permissions/permission-registry';
import { SetupWalletsDto, VerifyWalletsDto } from './dto/wallet-setup.dto';
import express from 'express';

@ApiTags('Admin - Blockchain Config')
@Controller('staff/blockchain-config')
@UseGuards(SessionAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class BlockchainConfigController {
  constructor(
    private readonly tokenBurnService: TokenBurnService,
    private readonly chainConfigService: ChainConfigService,
    private readonly walletSetupService: WalletSetupService,
  ) {}

  // Get active chains
  @Get('active-chains')
  @Permissions(PERMISSIONS.READ_BURN_WALLETS)
  @ApiOperation({ summary: 'Get all active chains' })
  @ApiResponse({ status: 200, description: 'Active chains retrieved' })
  async getActiveChains() {
    const chains = await this.chainConfigService.getActiveChains();
    return chains.map((chain) => ({
      chainId: chain.chainId,
      chainName: chain.name,
      isTestnet: chain.isTestnet,
    }));
  }

  // Get all burn wallets
  @Get('burn-wallets')
  @Permissions(PERMISSIONS.READ_BURN_WALLETS)
  @ApiOperation({ summary: 'Get all burn wallets' })
  @ApiResponse({ status: 200, description: 'Burn wallets retrieved' })
  async getBurnWallets() {
    return this.tokenBurnService.getBurnWalletAddresses();
  }

  // Get burn wallet balance by chain ID (burn wallets are env-configured, no DB)
  @Get('burn-wallets/balance/:chainId')
  @Permissions(PERMISSIONS.READ_BURN_WALLETS)
  @ApiOperation({ summary: 'Get burn wallet balance for a chain' })
  @ApiResponse({ status: 200, description: 'Burn wallet balance retrieved' })
  @ApiParam({
    name: 'chainId',
    description: 'Chain ID (e.g. 421614 for Arbitrum Sepolia)',
  })
  async getBurnWalletBalance(@Param('chainId') chainId: string) {
    return this.tokenBurnService.getBurnWalletBalance(chainId);
  }

  @Get('wallets/status')
  @Permissions(PERMISSIONS.READ_BURN_WALLETS)
  @ApiOperation({ summary: 'Get burn wallet status for all chains' })
  @ApiResponse({
    status: 200,
    description: 'Burn wallet status for all chains retrieved',
  })
  async getAllChainsWalletStatus() {
    return this.walletSetupService.getAllChainsWalletStatus();
  }

  @Get('wallets/status/:chainId')
  @Permissions(PERMISSIONS.READ_BURN_WALLETS)
  @ApiOperation({ summary: 'Get burn wallet status for a specific chain' })
  @ApiResponse({
    status: 200,
    description: 'Burn wallet status for chain retrieved',
  })
  @ApiParam({
    name: 'chainId',
    description: 'Chain ID to get burn wallet status for',
  })
  async getChainWalletStatus(@Param('chainId') chainId: string) {
    return this.walletSetupService.getChainWalletStatus(chainId);
  }

  @Post('wallets/setup')
  @Permissions(PERMISSIONS.BLOCKCHAIN_SETTINGS_UPDATE)
  @ApiOperation({
    summary: 'Setup burn wallet for a chain (on-chain + database)',
  })
  @ApiResponse({
    status: 200,
    description: 'Burn wallet configured successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid data or configuration error',
  })
  @ApiBody({ type: SetupWalletsDto })
  async setupWallets(
    @Body() dto: SetupWalletsDto,
    @CurrentStaffId() staffId: string,
    @Req() request: express.Request,
  ) {
    return this.walletSetupService.setupWallets(dto, staffId, request);
  }

  @Post('wallets/verify')
  @Permissions(PERMISSIONS.READ_BURN_WALLETS)
  @ApiOperation({ summary: 'Verify burn wallet configuration for a chain' })
  @ApiResponse({
    status: 200,
    description: 'Burn wallet configuration verified',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid data or verification failed',
  })
  @ApiBody({ type: VerifyWalletsDto })
  async verifyWallets(@Body() dto: VerifyWalletsDto) {
    return this.walletSetupService.verifyWallets(dto);
  }
}
