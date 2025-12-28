import {
  IsEnum,
  IsString,
  IsOptional,
  IsBoolean,
  MinLength,
} from 'class-validator';
import { PaymentMethod } from '../../../prisma/generated';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// DTOs
export class CreatePaymentAccountDto {
  @ApiProperty({ enum: PaymentMethod, example: 'MOBILE_MONEY' })
  @IsEnum(PaymentMethod)
  type: PaymentMethod;

  @ApiProperty({ example: 'MTN Mobile Money', description: 'Provider name' })
  @IsString()
  @MinLength(2)
  provider: string;

  @ApiProperty({
    example: 'HackerBoost Collections',
    description: 'Account name',
  })
  @IsString()
  @MinLength(2)
  accountName: string;

  @ApiProperty({ example: '0241234567', description: 'Account number' })
  @IsString()
  @MinLength(5)
  accountNumber: string;

  @ApiPropertyOptional({ example: 'GHS', description: 'Currency code' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({
    example: 'Send money using the number above',
    description: 'Instructions for users',
  })
  @IsOptional()
  @IsString()
  instructions?: string;
}

export class UpdatePaymentAccountDto {
  @ApiPropertyOptional({
    example: 'Vodafone Cash',
    description: 'Provider name',
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  provider?: string;

  @ApiPropertyOptional({
    example: 'HackerBoost Collections',
    description: 'Account name',
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  accountName?: string;

  @ApiPropertyOptional({ example: '0501234567', description: 'Account number' })
  @IsOptional()
  @IsString()
  @MinLength(5)
  accountNumber?: string;

  @ApiPropertyOptional({ example: true, description: 'Account active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    example: 'Updated instructions',
    description: 'Instructions for users',
  })
  @IsOptional()
  @IsString()
  instructions?: string;
}
