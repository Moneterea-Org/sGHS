import { Module, Logger } from '@nestjs/common';

import { TransactionController } from './token-transactions.controller';
import { TokenTransactionService } from './token-transactions.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { AuditLogsModule } from 'src/auditlogs/auditlogs.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { LimitsService } from 'src/limits/limits.service';
import { MailService } from 'src/mail/mail.service';
import { TokenMintModule } from 'src/blockchain-config/token-mint/token-mint.module';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';

@Module({
  imports: [PrismaModule, AuditLogsModule, TokenMintModule],
  controllers: [TransactionController],
  providers: [
    TokenTransactionService,
    AuditLogsService,
    LimitsService,
    MailService,
    ChainConfigService,
    TokenConfigService,
    Logger,
  ],
  exports: [TokenTransactionService],
})
export class TokenTransactionModule {}
