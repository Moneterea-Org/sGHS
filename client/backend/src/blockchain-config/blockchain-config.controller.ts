import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ChainConfigService } from './chain-config.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';

@ApiTags('Blockchain Config')
@Controller('blockchain-config')
export class BlockchainConfigController {
  constructor(private readonly chainConfigService: ChainConfigService) {}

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

  /** @deprecated Redemption uses unique addresses per redemption; returns empty array. */
  @Get('burn-addresses')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({
    summary: '[Deprecated] Burn addresses – returns []',
    description:
      'Redemptions use a unique address per redemption. This endpoint returns an empty array for backward compatibility.',
  })
  @ApiResponse({ status: 200, description: 'Empty array' })
  getBurnAddresses() {
    return [];
  }
}
