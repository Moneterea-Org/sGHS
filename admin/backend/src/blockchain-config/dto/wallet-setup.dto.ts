import { IsString, IsNotEmpty, Matches, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SetupWalletsDto {
  @ApiProperty({
    description:
      'Chain ID (e.g., "97" for BSC Testnet, "84532" for Base Sepolia)',
    example: '97',
  })
  @IsString()
  @IsNotEmpty()
  chainId: string;

  @ApiProperty({
    description:
      'Burn wallet address (can only burn tokens). Must be configured as minter on-chain.',
    example: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^0x[a-fA-F0-9]{40}$/, {
    message: 'Invalid Ethereum address format',
  })
  burnWalletAddress: string;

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

export class VerifyWalletsDto {
  @ApiProperty({
    description: 'Chain ID',
    example: '97',
  })
  @IsString()
  @IsNotEmpty()
  chainId: string;

  @ApiProperty({
    description: 'Burn wallet address to verify',
    example: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^0x[a-fA-F0-9]{40}$/, {
    message: 'Invalid Ethereum address format',
  })
  burnWalletAddress: string;
}
