import { IsOptional, IsString, IsBoolean } from 'class-validator';

export class MetadataDto {
  @IsOptional()
  @IsString()
  loginMethod?: string;

  @IsOptional()
  @IsBoolean()
  twoFactorEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  firstLogin?: boolean;
}
