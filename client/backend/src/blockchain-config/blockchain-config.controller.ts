import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BurnWalletReadService } from './burn-wallet-read.service';
import { ChainConfigService } from './chain-config.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';

@ApiTags('Blockchain Config')
@Controller('blockchain-config')
export class BlockchainConfigController {
  constructor(
    private readonly burnWalletReadService: BurnWalletReadService,
    private readonly chainConfigService: ChainConfigService,
  ) {}

  @Get('active-chains')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({
    summary: 'Get active chains for wallets',
    description: 'Returns a list of active blockchain chains for sGHS',
  })
  @ApiResponse({ status: 200, description: 'List of active chains' })
  getActiveChains() {
    return { chains: this.chainConfigService.getActiveChains() };
  }

  @Get('burn-addresses')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({
    summary: 'Get platform burn wallet addresses for redeeming sGHS',
    description:
      'Returns all active burn wallet addresses where users can send sGHS tokens for redemption',
  })
  @ApiResponse({ status: 200, description: 'Burn wallet addresses retrieved' })
  async getBurnAddresses() {
    return this.burnWalletReadService.getBurnWalletAddresses();
  }
}
