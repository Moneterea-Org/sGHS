import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEthereumAddress,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class SendTransactionDto {
  @ApiProperty({
    example: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
    description: 'Recipient wallet address',
  })
  @IsString()
  @IsNotEmpty()
  toAddress: string;

  @ApiProperty({
    example: '1.5',
    description: 'Amount to send',
  })
  @IsString()
  @IsNotEmpty()
  amount: string;
}

export class AddChainDto {
  @ApiProperty({
    example: '42161',
    description:
      'Chain ID to add (e.g., 137 for Polygon, 42161 for Arbitrum, 8453 for Base)',
  })
  @IsString()
  @IsNotEmpty()
  chainId: string;

  @ApiProperty({
    example: 'ethereum',
    required: false,
    description: 'Blockchain type (e.g., ethereum, evm)',
  })
  @IsString()
  blockchain: string;
}

export class SetPrimaryChainDto {
  @ApiProperty({
    example: '42161',
    description: 'Chain ID to set as primary',
  })
  @IsString()
  @IsNotEmpty()
  chainId: string;

  @ApiProperty({
    example: 'ethereum',
    required: false,
    description: 'Blockchain type (e.g., ethereum, evm)',
  })
  @IsString()
  blockchain: string;
}

/**
 * DTO for linking an existing wallet
 */
export class LinkWalletDto {
  @ApiProperty({
    description: 'Ethereum wallet address (checksummed)',
    example: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
  })
  @IsEthereumAddress()
  @IsNotEmpty()
  address: string;

  @ApiProperty({
    description: 'Preferred chain ID for minting sGHS by default',
    example: '42161',
    enum: ['1', '42161', '137', '10', '8453'], // Ethereum, Arbitrum, Polygon, Optimism, Base
  })
  @IsString()
  @IsNotEmpty()
  preferredChainId: string;

  @ApiPropertyOptional({
    description: 'Custom label for this wallet',
    example: 'My MetaMask Wallet',
    maxLength: 50,
  })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  label?: string;
}

/**
 * DTO for verifying wallet ownership
 */
export class VerifyWalletDto {
  @ApiProperty({
    description: 'Signature from wallet (signed message)',
    example: '0x1234567890abcdef...',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(130) // Ethereum signatures are typically 132 chars (0x + 130 hex chars)
  signature: string;

  @ApiProperty({
    description: 'Original message that was signed',
    example: 'Welcome to sGHS!\n\nPlease sign this message to verify...',
  })
  @IsString()
  @IsNotEmpty()
  message: string;
}

/**
 * DTO for setting preferred chain
 */
export class SetPreferredChainDto {
  @ApiProperty({
    description: 'Chain ID to set as preferred',
    example: '42161',
    enum: ['1', '42161', '137', '10', '8453'],
  })
  @IsString()
  @IsNotEmpty()
  chainId: string;
}

/**
 * DTO for updating wallet label
 */
export class UpdateWalletDto {
  @ApiPropertyOptional({
    description: 'Custom label for this wallet',
    example: 'My Hardware Wallet',
    maxLength: 50,
  })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  label?: string;
}
