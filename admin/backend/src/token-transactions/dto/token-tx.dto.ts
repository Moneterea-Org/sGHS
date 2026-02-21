import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsNumberString,
  Matches,
  IsEthereumAddress,
  IsOptional,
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
  @ApiProperty({
    description: 'Unique identifier for the mint request',
    required: true,
  })
  @IsString({ message: 'Mint ID must be a string' })
  mintId: string;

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

  @ApiProperty({
    description: 'Optional notes or comments for the mint action',
    example: 'Verification complete, all documents verified',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Notes must be a string' })
  notes?: string;
}
