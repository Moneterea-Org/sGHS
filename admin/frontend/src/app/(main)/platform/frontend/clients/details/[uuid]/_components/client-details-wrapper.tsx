"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useClientDetails } from "@/hooks/use-clients";
import { Loader2 } from "lucide-react";

import { AuditLogsTab } from "./audit-logs-tab";
import { ClientHeader } from "./client-header";
import { ClientOverviewCard } from "./client-overview-card";
import { KycDocumentsTab } from "./kyc-documents-tab";
import { OverviewTab } from "./overview-tab";
import { SecurityTab } from "./security-tab";
import { SupportTab } from "./support-tab";
import { TransactionsTab } from "./transactions-tab";

interface ClientDetailsWrapperProps {
  uuid: string;
}

export function ClientDetailsWrapper({ uuid }: ClientDetailsWrapperProps) {
  const { data: clientDetails, isLoading, error } = useClientDetails(uuid);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-destructive">
          Error loading client details: {error.message}
        </div>
      </div>
    );
  }

  if (!clientDetails) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Client not found</div>
      </div>
    );
  }

  // Transform API data to match component expectations
  // Note: Some tabs may need empty arrays if data is not available
  const transformedData = {
    clientDetails: {
      firstName: clientDetails.firstName,
      lastName: clientDetails.lastName,
      email: clientDetails.email,
      phone: clientDetails.phone,
      dateOfBirth: clientDetails.dateOfBirth
        ? new Date(clientDetails.dateOfBirth).toLocaleDateString("en-US")
        : "N/A",
      nationalId: clientDetails.businessProfile?.registrationNumber || "N/A",
      address: clientDetails.address || "N/A",
      annualIncome: "N/A", // Not in API
      occupation: clientDetails.businessProfile?.businessName || "N/A",
      employer: clientDetails.businessProfile?.businessName || "N/A",
      verificationStatus: clientDetails.verificationStatus,
      kycLevel: clientDetails.kycLevel,
      createdAt: clientDetails.createdAt,
      lastLogin: clientDetails.lastLogin,
    },
    sghsWallet: {
      balance: clientDetails.tokenDetails.balance,
      transactionCount: clientDetails.tokenDetails.transactionCount,
      walletAddress: "N/A", // Not in API response
    },
    complianceInfo: {
      riskLevel: clientDetails.complianceInfo.riskLevel,
      amlRiskScore: clientDetails.complianceInfo.amlRiskScore,
      flaggedTransactions: clientDetails.complianceInfo.flaggedTransactions,
    },
    performanceMetrics: {
      totalVolume: `GH₵${clientDetails.fiatDetails.lifetimeDeposits.toLocaleString()}`,
      averageTransactionSize: "N/A", // Calculate if needed
      successRate: 100, // Calculate if needed
      complianceScore: clientDetails.complianceInfo.amlRiskScore,
      accountAge: calculateAccountAge(clientDetails.createdAt),
    },
    recentActivity: [], // Empty for now - can be fetched separately if endpoint exists
    transactionHistory: [], // Empty for now - can be fetched separately if endpoint exists
    kycDocuments: [], // Empty for now - can be fetched separately if endpoint exists
    auditLogs: [], // Empty for now - can be fetched separately if endpoint exists
    securityInfo: {
      twoFactorEnabled: clientDetails.securityInfo.twoFactorEnabled,
      biometricEnabled: false, // Not in API
      backupPhrase: "secured", // Not in API
      failedLoginAttempts: clientDetails.securityInfo.failedLoginCount,
      deviceTrust: [], // Not in API
    },
    supportTickets: [], // Empty for now - can be fetched separately if endpoint exists
    notifications: [], // Empty for now - can be fetched separately if endpoint exists
  };

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {/* Header */}
      <ClientHeader clientDetails={clientDetails} uuid={uuid} />

      {/* Client Overview Card */}
      <ClientOverviewCard
        clientDetails={transformedData.clientDetails}
        sghsWallet={transformedData.sghsWallet}
        complianceInfo={transformedData.complianceInfo}
        performanceMetrics={transformedData.performanceMetrics}
      />

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="kyc">KYC Documents</TabsTrigger>
          <TabsTrigger value="audit">Audit Logs</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="support">Support</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <OverviewTab
            clientDetails={transformedData.clientDetails}
            performanceMetrics={transformedData.performanceMetrics}
            recentActivity={transformedData.recentActivity}
          />
        </TabsContent>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="space-y-4">
          <TransactionsTab transactionHistory={transformedData.transactionHistory} />
        </TabsContent>

        {/* KYC Documents Tab */}
        <TabsContent value="kyc" className="space-y-4">
          <KycDocumentsTab kycDocuments={transformedData.kycDocuments} />
        </TabsContent>

        {/* Audit Logs Tab */}
        <TabsContent value="audit" className="space-y-4">
          <AuditLogsTab auditLogs={transformedData.auditLogs} />
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-4">
          <SecurityTab securityInfo={transformedData.securityInfo} />
        </TabsContent>

        {/* Support Tab */}
        <TabsContent value="support" className="space-y-4">
          <SupportTab
            supportTickets={transformedData.supportTickets}
            notifications={transformedData.notifications}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function calculateAccountAge(createdAt: string): string {
  const created = new Date(createdAt);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - created.getTime());
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 30) {
    return `${diffDays} days`;
  } else if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return `${months} month${months > 1 ? "s" : ""}`;
  } else {
    const years = Math.floor(diffDays / 365);
    const months = Math.floor((diffDays % 365) / 30);
    if (months > 0) {
      return `${years} year${years > 1 ? "s" : ""}, ${months} month${months > 1 ? "s" : ""}`;
    }
    return `${years} year${years > 1 ? "s" : ""}`;
  }
}

