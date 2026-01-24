import { IsString, IsOptional, Matches } from 'class-validator';

export class UpdateCleanupSettingsDto {
  @IsOptional()
  @IsString()
  @Matches(
    /^[\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+$/,
    {
      message:
        'Invalid cron expression format (must be 5 space-separated fields)',
    },
  )
  loginAttemptsCron?: string;

  @IsOptional()
  @IsString()
  @Matches(
    /^[\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+$/,
    {
      message:
        'Invalid cron expression format (must be 5 space-separated fields)',
    },
  )
  auditLogsCron?: string;

  @IsOptional()
  @IsString()
  @Matches(
    /^[\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+$/,
    {
      message:
        'Invalid cron expression format (must be 5 space-separated fields)',
    },
  )
  refreshTokensCron?: string;

  @IsOptional()
  @IsString()
  @Matches(
    /^[\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+$/,
    {
      message:
        'Invalid cron expression format (must be 5 space-separated fields)',
    },
  )
  signupTokensCron?: string;

  @IsOptional()
  @IsString()
  @Matches(
    /^[\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+$/,
    {
      message:
        'Invalid cron expression format (must be 5 space-separated fields)',
    },
  )
  recentActivitiesCron?: string;

  @IsOptional()
  @IsString()
  @Matches(
    /^[\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+$/,
    {
      message:
        'Invalid cron expression format (must be 5 space-separated fields)',
    },
  )
  failedLoginResetCron?: string;

  @IsOptional()
  @IsString()
  @Matches(
    /^[\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+$/,
    {
      message:
        'Invalid cron expression format (must be 5 space-separated fields)',
    },
  )
  passwordExpiryCron?: string;

  @IsOptional()
  @IsString()
  @Matches(
    /^[\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+$/,
    {
      message:
        'Invalid cron expression format (must be 5 space-separated fields)',
    },
  )
  orphanedDocumentsCron?: string;

  @IsOptional()
  @IsString()
  @Matches(
    /^[\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+$/,
    {
      message:
        'Invalid cron expression format (must be 5 space-separated fields)',
    },
  )
  databaseOptimizeCron?: string;

  @IsOptional()
  @IsString()
  @Matches(
    /^[\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+ [\w\*\-\/,]+$/,
    {
      message:
        'Invalid cron expression format (must be 5 space-separated fields)',
    },
  )
  anonymizeStaffCron?: string;
}
