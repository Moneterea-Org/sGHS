import {
  IsString,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsArray,
  ValidateNested,
  IsEnum,
  Min,
  Max,
  Matches,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SmartContractAddressDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  chainId: string;

  @IsString()
  chainName: string;

  @IsString()
  @Matches(/^0x[a-fA-F0-9]{40}$/, {
    message: 'Invalid Ethereum address format',
  })
  contractAddress: string;

  @IsArray()
  abi: unknown[];

  @IsBoolean()
  isTestnet: boolean;

  @IsBoolean()
  isActive: boolean;
}

export class TokenConfigDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  symbol: string;

  @IsString()
  name: string;

  @IsNumber()
  @Min(0)
  @Max(18)
  decimals: number;

  @IsEnum(['stablecoin', 'native', 'other'])
  type: 'stablecoin' | 'native' | 'other';

  @IsBoolean()
  isActive: boolean;
}

export class NativeCurrencyDto {
  @IsString()
  name: string;

  @IsString()
  symbol: string;

  @IsNumber()
  @Min(0)
  @Max(18)
  decimals: number;
}

export class GasPriceDto {
  @IsString()
  min: string;

  @IsString()
  max: string;
}

export class ChainConfigDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  chainId: string;

  @IsString()
  @Matches(/^0x[a-fA-F0-9]+$/, { message: 'Invalid hex format' })
  chainIdHex: string;

  @IsString()
  name: string;

  @IsString()
  shortName: string;

  @IsString()
  rpcUrl: string;

  @IsArray()
  @IsString({ each: true })
  rpcUrls: string[];

  @ValidateNested()
  @Type(() => NativeCurrencyDto)
  nativeCurrency: NativeCurrencyDto;

  @IsString()
  blockExplorer: string;

  @IsOptional()
  @IsString()
  blockExplorerApi?: string;

  @IsBoolean()
  isTestnet: boolean;

  @IsBoolean()
  isActive: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => GasPriceDto)
  gasPrice?: GasPriceDto;
}

export class UpdateBlockchainSettingsDto {
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SmartContractAddressDto)
  smartContracts?: SmartContractAddressDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TokenConfigDto)
  tokens?: TokenConfigDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChainConfigDto)
  chains?: ChainConfigDto[];

  @IsOptional()
  @IsString()
  defaultChain?: string;
}
