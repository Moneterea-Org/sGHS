import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ClientOverviewCardProps {
  clientDetails: {
    firstName: string;
    lastName: string;
    email: string;
    occupation: string;
    employer: string;
    verificationStatus: string;
    kycLevel: string;
    createdAt: string;
    lastLogin: string | null;
  };
  sghsWallet: {
    balance: string;
    transactionCount: number;
    walletAddress: string;
  };
  complianceInfo: {
    riskLevel: string;
    amlRiskScore: number;
    flaggedTransactions: number;
  };
  performanceMetrics: {
    accountAge: string;
  };
}

export function ClientOverviewCard({
  clientDetails,
  sghsWallet,
  complianceInfo,
  performanceMetrics,
}: ClientOverviewCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
                <span className="text-lg font-semibold">
                  {clientDetails.firstName[0]}
                  {clientDetails.lastName[0]}
                </span>
              </div>
              <div>
                <div className="text-xl">
                  {clientDetails.firstName} {clientDetails.lastName}
                </div>
                <div className="text-sm text-muted-foreground">
                  {clientDetails.email}
                </div>
              </div>
            </CardTitle>
            <CardDescription className="mt-2">
              {clientDetails.occupation} at {clientDetails.employer}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              className={
                clientDetails.verificationStatus === "verified"
                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                  : clientDetails.verificationStatus === "pending"
                    ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                    : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
              }
            >
              {clientDetails.verificationStatus.charAt(0).toUpperCase() +
                clientDetails.verificationStatus.slice(1)}
            </Badge>
            <Badge variant="outline">
              {clientDetails.kycLevel.charAt(0).toUpperCase() +
                clientDetails.kycLevel.slice(1)}{" "}
              KYC
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* sGHS Wallet Info */}
          <div className="space-y-2">
            <h4 className="font-medium text-sm text-muted-foreground">
              sGHS Wallet
            </h4>
            <div className="space-y-1">
              <div className="text-2xl font-bold">GH₵{sghsWallet.balance}</div>
              <div className="text-sm text-muted-foreground">
                {sghsWallet.transactionCount} transactions
              </div>
              <div className="text-xs text-muted-foreground font-mono">
                {sghsWallet.walletAddress.slice(0, 10)}...
                {sghsWallet.walletAddress.slice(-8)}
              </div>
            </div>
          </div>

          {/* Compliance Info */}
          <div className="space-y-2">
            <h4 className="font-medium text-sm text-muted-foreground">
              Compliance
            </h4>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge
                  className={
                    complianceInfo.riskLevel === "low"
                      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                      : complianceInfo.riskLevel === "medium"
                        ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                        : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                  }
                >
                  {complianceInfo.riskLevel.charAt(0).toUpperCase() +
                    complianceInfo.riskLevel.slice(1)}{" "}
                  Risk
                </Badge>
              </div>
              <div className="text-sm text-muted-foreground">
                AML Score: {complianceInfo.amlRiskScore}/100
              </div>
              <div className="text-sm text-muted-foreground">
                Flagged: {complianceInfo.flaggedTransactions} transactions
              </div>
            </div>
          </div>

          {/* Account Info */}
          <div className="space-y-2">
            <h4 className="font-medium text-sm text-muted-foreground">
              Account
            </h4>
            <div className="space-y-1">
              <div className="text-sm">
                Created:{" "}
                {new Date(clientDetails.createdAt).toLocaleDateString("en-US")}
              </div>
              <div className="text-sm text-muted-foreground">
                Last login:{" "}
                {clientDetails.lastLogin
                  ? new Date(clientDetails.lastLogin).toLocaleDateString(
                      "en-US",
                    )
                  : "Never"}
              </div>
              <div className="text-sm text-muted-foreground">
                Account age: {performanceMetrics.accountAge}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
