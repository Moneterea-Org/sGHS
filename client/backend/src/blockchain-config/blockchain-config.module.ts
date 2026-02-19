import { Module, Global } from '@nestjs/common';
import { ChainConfigService } from './chain-config.service';
import { TokenConfigService } from './token-config.service';
import { BurnWalletReadService } from './burn-wallet-read.service';
import { AbiService } from './abi.service';
import { BlockchainConfigController } from './blockchain-config.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Global()
@Module({
  imports: [PrismaModule],
  controllers: [BlockchainConfigController],
  providers: [
    ChainConfigService,
    TokenConfigService,
    BurnWalletReadService,
    AbiService,
  ],
  exports: [
    ChainConfigService,
    TokenConfigService,
    BurnWalletReadService,
    AbiService,
  ],
})
export class BlockchainConfigModule {}
