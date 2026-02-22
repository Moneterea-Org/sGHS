import { Module, Global } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { BlockchainSettingsController } from './blockchain-settings.controller';
import { BlockchainSettingsService } from './blockchain-settings.service';
import { ChainConfigService } from '../blockchain-config/chain-config.service';
import { TokenConfigService } from '../blockchain-config/token-config.service';
import { TokenBurnService } from '../blockchain-config/token-burn.service';
import { BlockchainConfigController } from '../blockchain-config/blockchain-config.controller';
import { WalletSetupService } from '../blockchain-config/wallet-setup.service';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditLogsModule } from '../auditlogs/auditlogs.module';

@Global()
@Module({
  imports: [PrismaModule, AuditLogsModule, EventEmitterModule],
  controllers: [BlockchainSettingsController, BlockchainConfigController],
  providers: [
    BlockchainSettingsService,
    ChainConfigService,
    TokenConfigService,
    TokenBurnService,
    WalletSetupService,
  ],
  exports: [
    BlockchainSettingsService,
    ChainConfigService,
    TokenConfigService,
    TokenBurnService,
    WalletSetupService,
  ],
})
export class BlockchainSettingsModule {}
