import { Module } from '@nestjs/common';
import { AuthPolicyController } from './auth-policy.controller';
import { AuthPolicyService } from './auth-policy.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { PrismaService } from 'src/prisma/prisma.service';

@Module({
  controllers: [AuthPolicyController],
  providers: [AuthPolicyService, AuditLogsService, PrismaService],
})
export class AuthPolicyModule {}
