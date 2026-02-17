import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, Matches } from 'class-validator';

export class AddBurnWalletDto {
  @ApiProperty({
    description: 'Chain ID',
    example: '42161',
  })
  @IsString()
  @IsNotEmpty()
  chainId: string;

  @ApiProperty({
    description: 'Wallet address (must be valid Ethereum address)',
    example: '0x1234567890123456789012345678901234567890',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^0x[a-fA-F0-9]{40}$/, {
    message: 'Invalid Ethereum address format',
  })
  address: string;

  @ApiProperty({
    description:
      'Private key (optional - for validation only. Must be set in .env as BURN_WALLET_PRIVATE_KEY_{CHAIN_ID})',
    example:
      '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
    required: false,
  })
  @IsString()
  @IsOptional()
  @Matches(/^(0x)?[a-fA-F0-9]{64}$/, {
    message: 'Invalid private key format (must be 64 hex characters)',
  })
  privateKey?: string;
}
