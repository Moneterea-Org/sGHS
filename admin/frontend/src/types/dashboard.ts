// Dashboard types matching the backend DTOs

export interface PlatformMetrics {
  totalReserveValue: number;
  reserveChange: number;
  activeUsers: number;
  userChange: number;
  dailyTransactions: number;
  transactionChange: number;
  complianceScore: number;
  complianceChange: number;
}

export interface TransactionVolumeData {
  month: string;
  volume: number;
  target: number;
}

export interface ReserveBreakdownItem {
  name: string;
  value: number;
  amount: number;
  color: string;
}

export interface RecentTransactionUser {
  name: string;
  email: string;
  avatar?: string;
}

export interface RecentTransaction {
  id: string;
  user: RecentTransactionUser;
  amount: string;
  type: string;
  status: string;
  date: string;
}

export interface ComplianceItem {
  id: number;
  name: string;
  status: string;
  score: number;
  growth: string;
  riskLevel: string;
  category: string;
}

export interface UserGrowthData {
  month: string;
  new: number;
  active: number;
  inactive: number;
}

export interface UserDemographics {
  ageGroup: string;
  users: number;
  percentage: string;
  growth: string;
  growthColor: string;
}

export interface RegionData {
  region: string;
  users: number;
  volume: string;
  growth: string;
  growthColor: string;
}

export interface DashboardData {
  metrics: PlatformMetrics;
  transactionData: TransactionVolumeData[];
  reserveBreakdown: ReserveBreakdownItem[];
  recentTransactions: RecentTransaction[];
  complianceItems: ComplianceItem[];
  userGrowth: UserGrowthData[];
  userDemographics: UserDemographics[];
  regionsData: RegionData[];
  lastUpdated: string;
}

