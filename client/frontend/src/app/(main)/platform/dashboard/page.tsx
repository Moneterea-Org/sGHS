import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getAuthUser, serverApi } from "@/middleware/auth-middleware";
import type { ApiStatsResponse } from "@/services/user-stats.service";
import {
  TransactionHistoryWithFiatAccount,
  UserStats,
} from "@/types/user-stats";

import { BalanceOverviewClient } from "./_components/balance-overview-client";
import { QuickActions } from "./_components/quick-actions";
import { TransactionSummaryClient } from "./_components/transaction-summary-client";

export default async function Page() {
  const user = await getAuthUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Fetch data server-side
  let recentTransactions: TransactionHistoryWithFiatAccount | null = null;
  let userStats: UserStats | null = null;
  let fiatBalance = "0";
  let sGHSBalance = "0";
  let initialBalances: any = null;
  let initialStats: ApiStatsResponse | null = null;

  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get("_sghs_userId")?.value;

    if (sessionId) {
      // Fetch user balances from new endpoint
      const balancesResponse = await serverApi.get("/users/balances", {
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
      });

      if (balancesResponse.data) {
        initialBalances = balancesResponse.data;
        const balances = balancesResponse.data;
        // Extract fiat balance (available)
        fiatBalance = (balances.fiat?.available || 0).toString();
        // Extract token balance
        sGHSBalance = (balances.token?.balance || 0).toString();
      }

      console.log("User balances:", balancesResponse.data);

      // Fetch recent transactions (limit to 3)
      const transactionsResponse = await serverApi.get(
        "/transactions/fiat/all",
        {
          params: {
            limit: 3,
            offset: 0,
          },
          headers: {
            Cookie: `_sghs_userId=${sessionId}`,
          },
        },
      );

      console.log("Recent transactions:", transactionsResponse.data);

      // Transform transactions to expected format
      if (transactionsResponse.data?.transactions) {
        const transactions = transactionsResponse.data.transactions;
        const total = transactionsResponse.data.total || 0;
        const limit = transactionsResponse.data.limit || 3;
        const offset = transactionsResponse.data.offset || 0;
        const hasMore = offset + limit < total;

        // Map status from API to expected format
        const mapStatus = (
          status: string,
        ): "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED" => {
          if (status === "POSTED") return "COMPLETED";
          if (status === "PENDING") return "PENDING";
          if (status === "FAILED") return "FAILED";
          if (status === "CANCELLED") return "CANCELLED";
          if (status === "COMPLETED") return "COMPLETED";
          return "COMPLETED"; // Default to completed for unknown statuses
        };

        recentTransactions = {
          transactions: transactions.map((tx: any) => ({
            id: tx.id,
            type: tx.type as "DEPOSIT" | "WITHDRAWAL",
            amount:
              typeof tx.amount === "number" ? tx.amount.toString() : tx.amount,
            currency: tx.currency,
            balanceAfter: "0", // Not provided in new API response
            reference: tx.reference || tx.id,
            description: tx.description || "",
            status: mapStatus(tx.status),
            fiatAccount: {
              name: tx.metadata?.fiatAccount?.accountName || "",
              provider: tx.metadata?.fiatAccount?.provider || "",
              type:
                tx.metadata?.fiatAccount?.type ||
                (tx.metadata?.paymentMethod === "BANK_TRANSFER"
                  ? "BANK"
                  : "MOMO"),
            },
            createdAt: tx.createdAt,
            completedAt: null, // Not provided in new API response
          })),
          pagination: {
            total,
            limit,
            offset,
            hasMore,
          },
        };
      }

      console.log("Recent transactions:", recentTransactions);

      // Fetch user stats from new endpoint
      const statsResponse = await serverApi.get(`/transactions/fiat/stats`, {
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
      });

      // Map API response to UserStats format
      if (statsResponse.data) {
        const apiStats = statsResponse.data;

        // Store full stats response for real-time updates
        initialStats = apiStats;

        // Use token balance from stats endpoint (more accurate)
        if (apiStats.token?.currentBalance !== undefined) {
          sGHSBalance = apiStats.token.currentBalance.toString();
        }

        // Also use fiat balance from stats if available
        if (apiStats.fiat?.currentBalance !== undefined) {
          fiatBalance = apiStats.fiat.currentBalance.toString();
        }

        userStats = {
          deposits: {
            total: apiStats.deposits?.total?.toString() || "0",
            count: apiStats.deposits?.count || 0,
          },
          withdrawals: {
            // Redemptions represent withdrawals/conversions
            total: apiStats.redemptions?.totalFiat?.toString() || "0",
            count: apiStats.redemptions?.count || 0,
          },
          refunds: {
            // Not provided in new API, default to 0
            total: "0",
            count: 0,
          },
          fees: {
            // Fees from redemptions
            total: apiStats.redemptions?.totalFees?.toString() || "0",
            count: apiStats.redemptions?.count > 0 ? 1 : 0,
          },
        };
      }

      console.log("User stats:", userStats);
    }
  } catch (error) {
    console.error("Failed to fetch dashboard data:", error);
    // Continue with null values - components will handle gracefully
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-16">
          <h1 className="text-5xl font-extralight tracking-tight">Dashboard</h1>
          <p className="mt-4 text-base text-muted-foreground/80">
            Your financial overview at a glance
          </p>
        </header>

        {/* Main Content */}
        <div className="space-y-16">
          <BalanceOverviewClient
            initialFiatBalance={fiatBalance}
            initialSGHSBalance={sGHSBalance}
            initialBalances={initialBalances}
            initialStats={initialStats}
          />
          <QuickActions />
          <TransactionSummaryClient
            initialTransactions={recentTransactions}
            initialStats={userStats}
          />
        </div>
      </div>
    </div>
  );
}
