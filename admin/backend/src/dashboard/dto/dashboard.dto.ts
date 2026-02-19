import { ApiProperty } from '@nestjs/swagger';

// ============================================================================
// PLATFORM METRICS
// ============================================================================

export class PlatformMetricsDto {
  @ApiProperty({ description: 'Total reserve value in GHS' })
  totalReserveValue: number;

  @ApiProperty({ description: 'Reserve change percentage' })
  reserveChange: number;

  @ApiProperty({ description: 'Number of active users' })
  activeUsers: number;

  @ApiProperty({ description: 'User change percentage' })
  userChange: number;

  @ApiProperty({ description: 'Daily transaction count' })
  dailyTransactions: number;

  @ApiProperty({ description: 'Transaction change percentage' })
  transactionChange: number;

  @ApiProperty({ description: 'Compliance score (0-100)' })
  complianceScore: number;

  @ApiProperty({ description: 'Compliance change percentage' })
  complianceChange: number;
}

// ============================================================================
// TRANSACTION VOLUME CHART
// ============================================================================

export class TransactionVolumeDataDto {
  @ApiProperty({ description: 'Month abbreviation (e.g., "Jan")' })
  month: string;

  @ApiProperty({ description: 'Transaction volume for the month' })
  volume: number;

  @ApiProperty({ description: 'Target volume for the month' })
  target: number;
}

// ============================================================================
// RESERVE BREAKDOWN
// ============================================================================

export class ReserveBreakdownItemDto {
  @ApiProperty({ description: 'Category name' })
  name: string;

  @ApiProperty({ description: 'Percentage value' })
  value: number;

  @ApiProperty({ description: 'Amount in GHS' })
  amount: number;

  @ApiProperty({ description: 'Color code for chart' })
  color: string;
}

// ============================================================================
// RECENT TRANSACTIONS
// ============================================================================

export class RecentTransactionUserDto {
  @ApiProperty({ description: 'User name' })
  name: string;

  @ApiProperty({ description: 'User email' })
  email: string;

  @ApiProperty({ description: 'User avatar URL', required: false })
  avatar?: string;
}

export class RecentTransactionDto {
  @ApiProperty({ description: 'Transaction ID' })
  id: string;

  @ApiProperty({ description: 'User information' })
  user: RecentTransactionUserDto;

  @ApiProperty({ description: 'Transaction amount' })
  amount: string;

  @ApiProperty({ description: 'Transaction type (mint, burn, transfer)' })
  type: string;

  @ApiProperty({ description: 'Transaction status' })
  status: string;

  @ApiProperty({ description: 'Relative time (e.g., "2 hours ago")' })
  date: string;
}

// ============================================================================
// COMPLIANCE STATUS
// ============================================================================

export class ComplianceItemDto {
  @ApiProperty({ description: 'Compliance item ID' })
  id: number;

  @ApiProperty({ description: 'Compliance item name' })
  name: string;

  @ApiProperty({ description: 'Status (active, pending, failed)' })
  status: string;

  @ApiProperty({ description: 'Compliance score (0-100)' })
  score: number;

  @ApiProperty({ description: 'Growth percentage' })
  growth: string;

  @ApiProperty({ description: 'Risk level (low, medium, high)' })
  riskLevel: string;

  @ApiProperty({ description: 'Category' })
  category: string;
}

// ============================================================================
// PLATFORM INSIGHTS
// ============================================================================

export class UserGrowthDataDto {
  @ApiProperty({ description: 'Month abbreviation' })
  month: string;

  @ApiProperty({ description: 'New users count' })
  new: number;

  @ApiProperty({ description: 'Active users count' })
  active: number;

  @ApiProperty({ description: 'Inactive users count' })
  inactive: number;
}

export class UserDemographicsDto {
  @ApiProperty({ description: 'Age group' })
  ageGroup: string;

  @ApiProperty({ description: 'Number of users' })
  users: number;

  @ApiProperty({ description: 'Percentage of total' })
  percentage: string;

  @ApiProperty({ description: 'Growth percentage' })
  growth: string;

  @ApiProperty({ description: 'Growth color class' })
  growthColor: string;
}

export class RegionDataDto {
  @ApiProperty({ description: 'Region name' })
  region: string;

  @ApiProperty({ description: 'Number of users' })
  users: number;

  @ApiProperty({ description: 'Transaction volume' })
  volume: string;

  @ApiProperty({ description: 'Growth percentage' })
  growth: string;

  @ApiProperty({ description: 'Growth color class' })
  growthColor: string;
}

// ============================================================================
// ONCHAIN METRICS
// ============================================================================

export class OnchainChainStatsDto {
  @ApiProperty({ description: 'Circulating supply for the chain' })
  circulatingSupply: number;

  @ApiProperty({ description: 'Total minted amount for the chain' })
  totalMinted: number;

  @ApiProperty({ description: 'Total burned amount for the chain' })
  totalBurned: number;

  @ApiProperty({ description: 'Mint volume for the last 24 hours' })
  mintVolume24h: number;

  @ApiProperty({ description: 'Burn volume for the last 24 hours' })
  burnVolume24h: number;

  @ApiProperty({ description: 'Mint volume for the last 7 days' })
  mintVolume7d: number;

  @ApiProperty({ description: 'Burn volume for the last 7 days' })
  burnVolume7d: number;

  @ApiProperty({ description: 'Remaining mint allowance for the chain' })
  remainingMintAllowance: number;

  @ApiProperty({ description: 'Whether token operations are paused on chain' })
  paused: boolean;

  @ApiProperty({ description: 'ISO timestamp of most recent mint', required: false, nullable: true })
  lastMintAt: string | null;

  @ApiProperty({ description: 'ISO timestamp of most recent burn', required: false, nullable: true })
  lastBurnAt: string | null;

  @ApiProperty({ description: 'Parity ratio' })
  parity: string;

  @ApiProperty({ description: 'Current drift percentage' })
  driftPercent: string;

  @ApiProperty({ description: 'Configured drift threshold percentage' })
  driftThresholdPercent: string;

  @ApiProperty({ description: 'Snapshot timestamp (ISO)' })
  lastSnapshot: string;
}

export class OnchainChainMetricsDto {
  @ApiProperty({ description: 'Chain ID' })
  chainId: string;

  @ApiProperty({ description: 'Chain display name' })
  chainName: string;

  @ApiProperty({ description: 'Chain short name' })
  chainShortName: string;

  @ApiProperty({ description: 'Per-chain onchain stats', type: OnchainChainStatsDto })
  stats: OnchainChainStatsDto;
}

// ============================================================================
// MAIN DASHBOARD RESPONSE
// ============================================================================

export class DashboardDataDto {
  @ApiProperty({ description: 'Platform metrics overview' })
  metrics: PlatformMetricsDto;

  @ApiProperty({
    description: 'Transaction volume data for chart',
    type: [TransactionVolumeDataDto],
  })
  transactionData: TransactionVolumeDataDto[];

  @ApiProperty({
    description: 'Reserve breakdown by category',
    type: [ReserveBreakdownItemDto],
  })
  reserveBreakdown: ReserveBreakdownItemDto[];

  @ApiProperty({
    description: 'Recent sGHS transactions',
    type: [RecentTransactionDto],
  })
  recentTransactions: RecentTransactionDto[];

  @ApiProperty({
    description: 'Compliance status items',
    type: [ComplianceItemDto],
  })
  complianceItems: ComplianceItemDto[];

  @ApiProperty({
    description: 'User growth data',
    type: [UserGrowthDataDto],
  })
  userGrowth: UserGrowthDataDto[];

  @ApiProperty({
    description: 'User demographics data',
    type: [UserDemographicsDto],
  })
  userDemographics: UserDemographicsDto[];

  @ApiProperty({
    description: 'Regional data',
    type: [RegionDataDto],
  })
  regionsData: RegionDataDto[];

  @ApiProperty({ description: 'Last updated timestamp' })
  lastUpdated: string;

  @ApiProperty({
    description: 'Onchain metrics grouped by chain',
    type: [OnchainChainMetricsDto],
  })
  onchainChains: OnchainChainMetricsDto[];
}
