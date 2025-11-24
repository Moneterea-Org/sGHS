import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsNumberString,
  Matches,
  IsEthereumAddress,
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
    description: 'Fiat account ID to deduct balance from',
    example: 'clx123456789',
    required: true,
  })
  @IsNotEmpty({ message: 'Fiat account ID is required' })
  @IsString({ message: 'Fiat account ID must be a string' })
  fiatAccountId: string;

  @ApiProperty({
    description: 'Wallet ID to receive sGHS tokens',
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
}
