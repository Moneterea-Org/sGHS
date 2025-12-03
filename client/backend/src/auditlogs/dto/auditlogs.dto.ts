import { IsString, IsOptional, IsEnum, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { MetadataDto } from './metadata.dto';
import * as auditLogType from 'src/@types/auditlogs/audit-log.type';

export class CreateAuditLogDto {
  @IsOptional()
  @IsString()
  userId?: string;

  @IsOptional()
  @IsString()
  staffId?: string | null;

  @IsString()
  action: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  resource?: string;

  @IsOptional()
  @IsString()
  resourceId?: string;

  @IsOptional()
  @IsEnum(['low', 'medium', 'high'], {
    message: 'Severity must be one of: low, medium, or high',
  })
  severity?: 'low' | 'medium' | 'high';

  @IsString()
  ipAddress: string;

  @IsOptional()
  @IsString()
  userAgent?: string;

  @IsEnum(['success', 'failed'], {
    message: 'Status must be either success or failed',
  })
  status: 'success' | 'failed';

  @IsOptional()
  @ValidateNested()
  @Type(() => MetadataDto)
  metadata?: auditLogType.AuditLogMetadata;
}
