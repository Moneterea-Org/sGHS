import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { MailModule } from '../mail/mail.module';
import { DocumentsModule } from '../documents/documents.module';
import { StaffService } from 'src/staff/staff.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { MFAService } from 'src/mfaservice/mfaservice.service';
import { SessionStrategy } from 'src/sucurity-guards/strategies/SessionStrategy';

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get('JWT_ACCESS_EXPIRY') || '15m',
        },
      }),
    }),
    MailModule,
    DocumentsModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionStrategy,
    StaffService,
    AuditLogsService,
    MFAService,
  ],
  exports: [AuthService],
})
export class AuthModule {}
