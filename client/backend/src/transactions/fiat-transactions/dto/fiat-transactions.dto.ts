import {
  IsNumber,
  IsString,
  IsEnum,
  IsOptional,
  Min,
  Max,
} from 'class-validator';
import {
  PaymentMethod,
  Prisma,
  TransactionStatus,
  TransactionType,
} from '../../../../prisma/generated';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { FiatLedgerType, FiatLedgerStatus } from '../../../../prisma/generated';

export class InitiateDepositDto {
  @ApiProperty({ example: 100.0, description: 'Amount to deposit in GHS' })
  @IsNumber()
  @Min(10, { message: 'Minimum deposit amount is GHS 10' })
  fiatAmount: number;

  @ApiProperty({
    example: 'clx0987654321fedcba',
    description: 'Fiat account ID',
  })
  @IsString()
  fiatAccountId: string;

  @ApiPropertyOptional({ enum: PaymentMethod, description: 'Payment method' })
  @IsEnum(PaymentMethod)
  @IsOptional()
  paymentMethod?: PaymentMethod;

  @ApiPropertyOptional({
    example: 'clx1234567890abcdef',
    description: 'Payment account ID',
  })
  @IsString()
  @IsOptional()
  paymentAccountId?: string;

  @ApiProperty({
    example: 'REF123456789',
    description: 'Reference number for the deposit',
  })
  @IsString()
  referenceNumber: string;
}

export class RecordTransactionDto {
  userId: string;
  fiatAccountId: string;
  type: TransactionType;
  amount: number;
  currency: string;
  reference: string;
  description?: string;
  metadata?: Prisma.JsonValue;
  status?: TransactionStatus;
}

export class TransactionQueryDto {
  @ApiPropertyOptional({
    example: 50,
    description: 'Number of records to return',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({ example: 0, description: 'Number of records to skip' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  offset?: number;

  @ApiPropertyOptional({
    enum: TransactionType,
    description: 'Filter by transaction type',
  })
  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;

  @ApiPropertyOptional({
    enum: TransactionStatus,
    description: 'Filter by transaction status',
  })
  @IsOptional()
  @IsEnum(TransactionStatus)
  status?: TransactionStatus;
}

export class CancelTransactionDto {
  @IsOptional()
  @IsString()
  reason?: string;
}

export class LedgerQueryDto {
  @ApiPropertyOptional({ example: 50 })
  @IsNumber()
  @IsOptional()
  limit?: number;

  @ApiPropertyOptional({ example: 0 })
  @IsNumber()
  @IsOptional()
  offset?: number;

  @ApiPropertyOptional({ enum: FiatLedgerType })
  @IsEnum(FiatLedgerType)
  @IsOptional()
  type?: FiatLedgerType;

  @ApiPropertyOptional({ enum: ['CREDIT', 'DEBIT'] })
  @IsEnum(['CREDIT', 'DEBIT'])
  @IsOptional()
  direction?: 'CREDIT' | 'DEBIT';

  @ApiPropertyOptional({ enum: FiatLedgerStatus })
  @IsEnum(FiatLedgerStatus)
  @IsOptional()
  status?: FiatLedgerStatus;

  @ApiPropertyOptional({ example: '2025-01-01' })
  @IsString()
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({ example: '2025-12-31' })
  @IsString()
  @IsOptional()
  endDate?: string;
}

export class DepositQueryDto {
  @ApiPropertyOptional({
    enum: TransactionStatus,
    description: 'Filter by deposit status',
    example: 'PENDING',
  })
  @IsOptional()
  @IsEnum(TransactionStatus)
  status?: TransactionStatus;
}
