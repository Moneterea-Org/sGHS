import { apiClient } from "./client";

// ============================================================================
// PLATFORM METRICS
// ============================================================================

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

// ============================================================================
// TRANSACTION VOLUME CHART
// ============================================================================

export interface TransactionVolumeData {
  month: string;
  volume: number;
  target: number;
}

// ============================================================================
// RESERVE BREAKDOWN
// ============================================================================

export interface ReserveBreakdownItem {
  name: string;
  value: number;
  amount: number;
  color: string;
}

// ============================================================================
// RECENT TRANSACTIONS
// ============================================================================

export interface RecentTransaction {
  id: string;
  user: {
    name: string;
    email: string;
  };
  amount: string;
  type: "mint" | "redeem" | "deposit" | "withdrawal";
  status: "completed" | "failed" | "pending";
  date: string;
}

// ============================================================================
// COMPLIANCE ITEMS
// ============================================================================

export interface ComplianceItem {
  id: number;
  name: string;
  status: "active" | "inactive";
  score: number;
  growth: string;
  riskLevel: "low" | "medium" | "high";
  category: string;
}

// ============================================================================
// USER GROWTH
// ============================================================================

export interface UserGrowthData {
  month: string;
  new: number;
  active: number;
  inactive: number;
}

// ============================================================================
// USER DEMOGRAPHICS
// ============================================================================

export interface UserDemographics {
  ageGroup: string;
  users: number;
  percentage: string;
  growth: string;
  growthColor: string;
}

// ============================================================================
// REGIONS DATA
// ============================================================================

export interface RegionData {
  region: string;
  users: number;
  volume: string;
  growth: string;
  growthColor: string;
}

// ============================================================================
// MAIN DASHBOARD RESPONSE
// ============================================================================

export interface DashboardDataResponse {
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

export const dashboardApi = {
  async getDashboardData(): Promise<DashboardDataResponse> {
    const response = await apiClient.get<DashboardDataResponse>("/dashboard");
    return response.data;
  },
};

