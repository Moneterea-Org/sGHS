import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { MailModule } from 'src/mail/mail.module';
import { UsersService } from 'src/users/user.service';
import { MFAService } from 'src/mfaservice/mfaservice.service';
import { SessionStrategy } from 'src/sucurity-guards/strategies/session-strategy';
import { DocumentsService } from 'src/documents/documents.service';
import { LimitsModule } from 'src/limits/limits.module';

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
    LimitsModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionStrategy,
    UsersService,
    AuditLogsService,
    MFAService,
    DocumentsService,
  ],
  exports: [AuthService],
})
export class AuthModule {}
