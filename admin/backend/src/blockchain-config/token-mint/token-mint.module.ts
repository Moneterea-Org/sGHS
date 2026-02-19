import { Module } from '@nestjs/common';
import { tokenMintService } from './token-mint.service';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AuditLogsModule } from 'src/auditlogs/auditlogs.module';
import { ChainConfigService } from '../chain-config.service';
import { TokenConfigService } from '../token-config.service';
import { AbiService } from '../abi.service';

@Module({
  imports: [PrismaModule, AuditLogsModule],
  providers: [
    tokenMintService,
    ChainConfigService,
    TokenConfigService,
    AbiService,
  ],
  exports: [tokenMintService],
})
export class TokenMintModule {}
