import {
  IsEnum,
  Max,
  IsObject,
  IsDate,
  IsInt,
  MinLength,
  IsJSON,
} from 'class-validator';
import {
  PaymentMethod,
  TransactionStatus,
  TransactionType,
} from '../../../prisma/generated';
import { Type } from 'class-transformer';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsString,
  IsOptional,
  Min,
  IsUUID,
  IsDateString,
} from 'class-validator';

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
}

// Mimicking Prisma.JsonValue type for demonstration purposes,
// often simply a generic type or unknown in DTO context.
type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

// --- DTO Definition ---

/**
 * Data Transfer Object for recording a new financial transaction.
 */
export class RecordTransactionDto {
  /**
   * The ID of the user initiating the transaction.
   */
  @IsString()
  @IsNotEmpty({ message: 'User ID cannot be empty.' })
  userId: string;

  /**
   * The ID of the fiat account involved (source/destination).
   */
  @IsString()
  @IsNotEmpty({ message: 'Fiat Account ID cannot be empty.' })
  fiatAccountId: string;

  /**
   * The type of the transaction (e.g., DEPOSIT, WITHDRAWAL).
   */
  @IsEnum(TransactionType, { message: 'Invalid transaction type provided.' })
  @IsNotEmpty()
  type: TransactionType;

  /**
   * The monetary amount of the transaction. Must be a positive number.
   * We use @Type(() => Number) to ensure the value is correctly parsed if it comes as a string (e.g., from a URL query or form data).
   */
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Amount must be a number with up to 2 decimal places.' },
  )
  @Min(0.01, { message: 'Amount must be greater than zero.' })
  amount: number;

  /**
   * The currency code (e.g., USD, EUR).
   */
  @IsString()
  @IsNotEmpty({ message: 'Currency cannot be empty.' })
  currency: string;

  /**
   * A unique identifier or reference code for the transaction.
   */
  @IsString()
  @IsNotEmpty({ message: 'Reference cannot be empty.' })
  reference: string;

  /**
   * An optional detailed description of the transaction.
   */
  @IsOptional()
  @IsString()
  description?: string;

  /**
   * Optional metadata stored as a JSON object (Prisma.JsonValue equivalent).
   * Note: Detailed structure validation for JSON/metadata is often done at the service layer.
   */
  @IsOptional()
  @IsObject()
  metadata?: JsonValue;

  /**
   * The optional current status of the transaction. Defaults might be handled by the service layer.
   */
  @IsOptional()
  @IsEnum(TransactionStatus, {
    message: 'Invalid transaction status provided.',
  })
  status?: TransactionStatus;
}

export class CancelTransactionDto {
  @IsOptional()
  @IsString()
  reason?: string;
}

export class ReconcileAccountDto {
  @ApiProperty({
    example: 15000.5,
    description: 'Bank statement balance in currency units',
  })
  @IsNumber()
  @IsNotEmpty()
  @Min(0)
  bankStatementBalance: number;

  @ApiProperty({
    example: '2025-11-10T00:00:00.000Z',
    description: 'Date of reconciliation',
  })
  @IsDate()
  @Type(() => Date) // Transform string to Date
  @IsNotEmpty()
  reconciliationDate: Date;

  @ApiPropertyOptional({
    example: 'Monthly reconciliation completed successfully',
    description: 'Optional notes about the reconciliation',
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  notes?: string;
}

export class TransactionQueryDto {
  @ApiPropertyOptional({
    example: 20,
    description: 'Maximum number of records to return',
    default: 20,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({
    example: 0,
    description: 'Number of records to skip',
    default: 0,
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number = 0;

  @ApiPropertyOptional({
    enum: TransactionType,
    example: 'DEPOSIT',
    description: 'Filter by transaction type',
  })
  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;

  @ApiPropertyOptional({
    enum: TransactionStatus,
    example: 'COMPLETED',
    description: 'Filter by transaction status',
  })
  @IsOptional()
  @IsEnum(TransactionStatus)
  status?: TransactionStatus;
}

export class ConfirmDepositDto {
  @ApiPropertyOptional({
    description: 'Actual amount received (if different from requested)',
    example: 1000,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  actualAmountReceived?: number;

  @ApiPropertyOptional({ description: 'Transaction date from bank' })
  @IsDateString()
  @IsOptional()
  transactionDate?: string;

  @ApiPropertyOptional({ description: 'Bank transaction reference' })
  @IsString()
  @IsOptional()
  bankReference?: string;

  @ApiPropertyOptional({ description: 'Admin notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class RejectDepositDto {
  @ApiProperty({ description: 'Reason for rejection' })
  @IsJSON()
  @IsOptional()
  description?: {
    reason?: string;
    notes?: string;
  };
}

export class ApproveWithdrawalDto {
  @ApiPropertyOptional({ description: 'Approval notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class RejectWithdrawalDto {
  @ApiProperty({ description: 'Reason for rejection' })
  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class PendingTransactionsQueryDto {
  @ApiPropertyOptional({ example: 50 })
  @IsNumber()
  @IsOptional()
  limit?: number;

  @ApiPropertyOptional({ example: 0 })
  @IsNumber()
  @IsOptional()
  offset?: number;

  @ApiPropertyOptional({ description: 'Filter by user ID' })
  @IsUUID()
  @IsOptional()
  userId?: string;
}

export class LedgerQueryDto {
  @ApiPropertyOptional({ example: 100 })
  @IsNumber()
  @IsOptional()
  limit?: number;

  @ApiPropertyOptional({ example: 0 })
  @IsNumber()
  @IsOptional()
  offset?: number;

  @ApiPropertyOptional({ example: '2025-01-01' })
  @IsDateString()
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({ example: '2025-12-31' })
  @IsDateString()
  @IsOptional()
  endDate?: string;
}
