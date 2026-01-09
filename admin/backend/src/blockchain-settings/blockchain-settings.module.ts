import { Module, Global } from '@nestjs/common';
import { BlockchainSettingsController } from './blockchain-settings.controller';
import { BlockchainSettingsService } from './blockchain-settings.service';
import { ChainConfigService } from '../blockchain-config/chain-config.service';
import { TokenConfigService } from '../blockchain-config/token-config.service';
import { TokenBurnService } from '../blockchain-config/token-burn.service';
import { BlockchainConfigController } from '../blockchain-config/blockchain-config.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditLogsModule } from '../auditlogs/auditlogs.module';

@Global()
@Module({
  imports: [PrismaModule, AuditLogsModule],
  controllers: [BlockchainSettingsController, BlockchainConfigController],
  providers: [BlockchainSettingsService, ChainConfigService, TokenConfigService, TokenBurnService],
  exports: [BlockchainSettingsService, ChainConfigService, TokenConfigService, TokenBurnService],
})
export class BlockchainSettingsModule {}
