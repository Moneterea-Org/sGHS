import { IsString, IsEnum, IsOptional, IsNotEmpty, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { FiatAccountType } from '@prisma/client';

export class CreateFiatAccountDto {
  @ApiProperty({ enum: FiatAccountType, example: 'BANK' })
  @IsEnum(FiatAccountType)
  type: FiatAccountType;

  @ApiProperty({ example: 'sahabia Yakubu' })
  @IsString()
  @IsNotEmpty()
  accountName: string;

  @ApiProperty({ example: '1234567890123' })
  @IsString()
  @IsNotEmpty()
  accountNumber: string;

  @ApiProperty({ example: 'ABSA' })
  @IsString()
  @IsNotEmpty()
  provider: string;

  @ApiProperty({ example: 'GHS', required: false })
  @IsOptional()
  currency?: string;

  @ApiProperty({ example: 'My Savings Account', required: false })
  @IsString()
  @IsOptional()
  label?: string;

  @ApiProperty({ example: 'For receiving payments', required: false })
  @IsString()
  @IsOptional()
  description?: string;
}

export class UpdateFiatAccountDto {
  @ApiProperty({ example: 'sahabia Yakubu', required: false })
  @IsString()
  @IsOptional()
  accountName?: string;

  @ApiProperty({ example: 'Business Account', required: false })
  @IsString()
  @IsOptional()
  label?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Enable or disable the account', required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class VerifyFiatAccountDto {
  @ApiProperty({ example: '1234' })
  @IsString()
  @IsNotEmpty()
  verificationCode: string;
}
