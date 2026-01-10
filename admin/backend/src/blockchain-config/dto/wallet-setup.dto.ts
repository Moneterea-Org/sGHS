import { IsString, IsNotEmpty, Matches, IsNumberString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SetupWalletsDto {
  @ApiProperty({
    description: 'Chain ID (e.g., "97" for BSC Testnet, "84532" for Base Sepolia)',
    example: '97',
  })
  @IsString()
  @IsNotEmpty()
  chainId: string;

  @ApiProperty({
    description: 'Mint wallet address (can mint new tokens)',
    example: '0x1234567890123456789012345678901234567890',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^0x[a-fA-F0-9]{40}$/, {
    message: 'Invalid Ethereum address format',
  })
  mintWalletAddress: string;

  @ApiProperty({
    description: 'Burn wallet address (can only burn tokens)',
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
      'Mint allowance in sGHS (with 2 decimals). Example: "10000000" = 10,000,000 sGHS',
    example: '10000000',
  })
  @IsString()
  @IsNotEmpty()
  @IsNumberString({}, { message: 'Mint allowance must be a number' })
  mintAllowance: string;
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
    description: 'Mint wallet address to verify',
    example: '0x1234567890123456789012345678901234567890',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^0x[a-fA-F0-9]{40}$/, {
    message: 'Invalid Ethereum address format',
  })
  mintWalletAddress: string;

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

