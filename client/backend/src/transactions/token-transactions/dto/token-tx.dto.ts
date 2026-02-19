import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '@prisma/client';
import {
  IsNotEmpty,
  IsString,
  IsNumberString,
  Matches,
  IsEthereumAddress,
  IsEnum,
} from 'class-validator';

export class SendSGHSDto {
  @ApiProperty({
    description: 'Blockchain chain ID',
    example: '421614',
    examples: {
      'arbitrum-sepolia': {
        value: '421614',
        description: 'Arbitrum Sepolia Testnet',
      },
      'polygon-amoy': {
        value: '80002',
        description: 'Polygon Amoy Testnet',
      },
    },
  })
  @IsNotEmpty({ message: 'Chain ID is required' })
  @IsString()
  @Matches(/^\d+$/, { message: 'Chain ID must be a numeric string' })
  chainId: string;

  @ApiProperty({
    description: 'Recipient wallet address (Ethereum address)',
    example: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
  })
  @IsNotEmpty({ message: 'Recipient address is required' })
  @IsString()
  @IsEthereumAddress({ message: 'Invalid Ethereum address' })
  toAddress: string;

  @ApiProperty({
    description: 'Amount of sGHS to send',
    example: '50',
    minimum: 0.01,
  })
  @IsNotEmpty({ message: 'Amount is required' })
  @IsNumberString({}, { message: 'Amount must be a valid number string' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'Amount must be a valid number with up to 2 decimal places',
  })
  amount: string;
}

export class MintSGHSDto {
  /**
   * NOTE: fiatAccountId is NOT used in the current implementation.
   * The system uses event-sourced balances computed from transactions.
   * This field is kept for backward compatibility but may be removed in the future.
   */
  @ApiProperty({
    description:
      'Fiat account ID (NOT CURRENTLY USED - kept for backward compatibility).',
    example: 'clx123456789',
    required: false,
    deprecated: true,
  })
  @IsString({ message: 'Fiat account ID must be a string' })
  fiatAccountId: string;

  @ApiProperty({
    description:
      'Wallet ID to receive sGHS tokens. Must be verified and belong to the specified chain.',
    example: 'clw987654321',
    required: true,
  })
  @IsNotEmpty({ message: 'Wallet ID is required' })
  @IsString({ message: 'Wallet ID must be a string' })
  walletId: string;

  @ApiProperty({
    description: 'Blockchain chain ID',
    example: '421614',
    required: true,
  })
  @IsNotEmpty({ message: 'Chain ID is required' })
  @IsString({ message: 'Chain ID must be a string' })
  @Matches(/^\d+$/, { message: 'Chain ID must be numeric' })
  chainId: string;

  @ApiProperty({
    description: 'Amount of sGHS to mint (in GHS)',
    example: '1000',
    minimum: 0.01,
    required: true,
  })
  @IsNotEmpty({ message: 'Amount is required' })
  @IsNumberString({}, { message: 'Amount must be a valid number' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'Amount must have up to 2 decimal places',
  })
  amount: string;

  @ApiPropertyOptional({ enum: PaymentMethod, description: 'Payment method' })
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @ApiPropertyOptional({
    example: 'clx1234567890abcdef',
    description: 'Payment account ID',
  })
  @IsString()
  paymentAccountId?: string;

  @ApiProperty({
    example: 'REF123456789',
    description: 'Reference number for the deposit',
  })
  @IsString()
  depositReference: string;

  @ApiProperty({
    description:
      'Idempotency key to prevent duplicate mints. Must be unique per mint request. Same key returns same result (idempotent).',
    example: 'mint-1704556800000-550e8400-e29b-41d4-a716-446655440000',
    required: true,
    pattern: '^[a-zA-Z0-9_-]{1,100}$',
  })
  @IsNotEmpty({ message: 'Idempotency key is required' })
  @IsString({ message: 'Idempotency key must be a string' })
  @Matches(/^[a-zA-Z0-9_-]{1,100}$/, {
    message:
      'Idempotency key must be alphanumeric with dashes/underscores, max 100 characters',
  })
  idempotencyKey: string;
}
