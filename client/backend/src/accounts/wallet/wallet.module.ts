import { Module } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { WalletController } from './wallet.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { AuditLogsModule } from 'src/auditlogs/auditlogs.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { MailService } from 'src/mail/mail.service';

@Module({
  imports: [PrismaModule, AuditLogsModule],
  controllers: [WalletController],
  providers: [
    WalletService,
    AuditLogsService,
    MailService,
  ],
  exports: [WalletService],
})
export class WalletModule {}
