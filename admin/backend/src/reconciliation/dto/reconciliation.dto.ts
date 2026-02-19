import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class ReconciliationRunDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  chainId: string;

  @ApiProperty({ enum: ['SUPPLY', 'INDEXER_LAG'] })
  checkType: string;

  @ApiProperty()
  onchainValue: string | null;

  @ApiProperty()
  offchainValue: string | null;

  @ApiProperty()
  delta: string | null;

  @ApiProperty({ enum: ['MATCH', 'MISMATCH', 'HEALED', 'FAILED'] })
  status: string;

  @ApiProperty({ required: false })
  resolutionNote: string | null;

  @ApiProperty({ required: false })
  metadata: Record<string, unknown> | null;

  @ApiProperty()
  detectedAt: Date;

  @ApiProperty()
  healedAt: Date | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty({ required: false })
  chainName?: string;
}

export class ReconciliationStatsDto {
  @ApiProperty()
  totalRuns: number;

  @ApiProperty()
  matchCount: number;

  @ApiProperty()
  mismatchCount: number;

  @ApiProperty()
  failedCount: number;

  @ApiProperty()
  healedCount: number;

  @ApiProperty()
  lastRunAt: Date | null;
}

export class GetReconciliationRunsQueryDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  chainId?: string;

  @ApiProperty({ required: false, enum: ['SUPPLY', 'INDEXER_LAG'] })
  @IsOptional()
  @IsIn(['SUPPLY', 'INDEXER_LAG'])
  checkType?: string;

  @ApiProperty({
    required: false,
    enum: ['MATCH', 'MISMATCH', 'HEALED', 'FAILED'],
  })
  @IsOptional()
  @IsIn(['MATCH', 'MISMATCH', 'HEALED', 'FAILED'])
  status?: string;

  @ApiProperty({ required: false, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiProperty({ required: false, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
