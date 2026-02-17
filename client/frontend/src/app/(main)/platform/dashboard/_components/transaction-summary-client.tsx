"use client";

import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";
import { TransactionHistoryWithFiatAccount, UserStats } from "@/types/user-stats";
import { useUserStats } from "@/hooks/use-user-stats";
import { useTransactionHistory } from "@/hooks/use-transaction-history";

interface TransactionSummaryClientProps {
  initialTransactions?: TransactionHistoryWithFiatAccount | null;
  initialStats?: UserStats | null;
}

function getTransactionIcon(type: string) {
  switch (type.toLowerCase()) {
    case "deposit":
      return ArrowDownLeft;
    case "withdrawal":
    case "withdraw":
      return ArrowUpRight;
    case "transfer":
    case "redeem":
      return ArrowLeftRight;
    default:
      return ArrowLeftRight;
  }
}

function formatTimestamp(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) {
    return `${diffMins}m`;
  } else if (diffHours < 24) {
    return `${diffHours}h`;
  } else {
    return `${diffDays}d`;
  }
}

export function TransactionSummaryClient({ 
  initialTransactions, 
  initialStats,
}: TransactionSummaryClientProps) {
  // Use React Query for real-time updates
  // If no initialData provided, React Query will fetch on client-side
  const { data: statsData, isLoading: isLoadingStats } = useUserStats(initialStats ?? null);
  const { data: transactionsData, isLoading: isLoadingTransactions } = useTransactionHistory(
    3, 
    0, 
    initialTransactions ?? null
  );

  const stats = statsData ?? initialStats ?? null;
  const transactions = transactionsData?.transactions ?? initialTransactions?.transactions ?? [];

  // Get latest 3 transactions
  const recentTransactions = transactions.slice(0, 3);

  // Calculate monthly stats
  const monthlyDeposits = stats ? parseFloat(stats.deposits.total) : 0;
  const monthlyWithdrawals = stats ? parseFloat(stats.withdrawals.total) : 0;
  const netFlow = monthlyDeposits - monthlyWithdrawals;

  return (
    <section className="grid grid-cols-1 gap-16 lg:grid-cols-[2fr_1fr]">
      {/* Recent Transactions */}
      <div className="space-y-8">
        <div className="flex items-center justify-between border-b border-border/50 pb-6">
          <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-muted-foreground/60">
            Recent Activity
          </p>
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-auto gap-1 p-0 font-light text-muted-foreground hover:text-foreground" 
            asChild
          >
            <Link href="/platform/stats/transaction-history" prefetch={true}>
              View all
              <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-sm text-muted-foreground/70">No transactions yet</p>
            <p className="mt-2 text-xs text-muted-foreground/50">
              Start by depositing funds to your wallet
            </p>
          </div>
        ) : (
          <div className="space-y-px">
            {recentTransactions.map((tx, index) => {
              const Icon = getTransactionIcon(tx.type);
              const isPositive = tx.type === "DEPOSIT";
              const amount = parseFloat(tx.amount);
              const timestamp = new Date(tx.createdAt);
              
              return (
                <Link
                  key={tx.id}
                  href={`/platform/stats/transaction-history`}
                  className="group relative flex items-center justify-between border-b border-border/30 bg-card px-1 py-6 transition-all duration-200 hover:bg-accent/30 hover:px-3"
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  <div className="flex items-center gap-5">
                    <div className={`relative rounded-full border bg-background p-2.5 transition-all duration-300 ${
                      isPositive 
                        ? "border-green-500/20 group-hover:border-green-500/40" 
                        : "border-border/50 group-hover:border-border"
                    }`}>
                      <Icon className={`h-3.5 w-3.5 transition-colors ${
                        isPositive 
                          ? "text-green-600/90 dark:text-green-500/90" 
                          : "text-muted-foreground/60"
                      }`} />
                      {isPositive && (
                        <div className="absolute inset-0 rounded-full bg-green-500/5 opacity-0 transition-opacity group-hover:opacity-100" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-light capitalize tracking-wide">{tx.type.toLowerCase()}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground/70 truncate">
                        {tx.reference}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-8">
                    <div className="text-right">
                      <p className={`text-lg font-extralight tabular-nums tracking-tight ${
                        isPositive 
                          ? "text-green-600/90 dark:text-green-500/90" 
                          : "text-foreground/90"
                      }`}>
                        {isPositive ? "+" : "−"}
                        {formatCurrency(amount, {
                          currency: tx.currency as "GHS" | "sGHS",
                        })}
                      </p>
                      <p className="mt-1.5 text-[10px] uppercase tracking-wider text-muted-foreground/50">
                        {formatTimestamp(timestamp)}
                      </p>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/30 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-muted-foreground/60" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Monthly Summary */}
      <div className="space-y-8 border-l border-border/30 pl-12">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-muted-foreground/60">
            This Month
          </p>
        </div>
        
        <div className="space-y-10">
          <div className="space-y-3">
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground/50">
              Deposits
            </p>
            <p className="text-4xl font-extralight tabular-nums tracking-tight text-green-600/90 dark:text-green-500/90">
              {formatCurrency(monthlyDeposits, { currency: "GHS" })}
            </p>
          </div>
          
          <div className="space-y-3">
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground/50">
              Withdrawals
            </p>
            <p className="text-4xl font-extralight tabular-nums tracking-tight">
              {formatCurrency(monthlyWithdrawals, { currency: "GHS" })}
            </p>
          </div>
          
          <div className="space-y-3 border-t border-border/30 pt-10">
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground/50">
              Net Flow
            </p>
            <p className={`text-4xl font-extralight tabular-nums tracking-tight ${
              netFlow >= 0 ? "text-primary/90" : "text-destructive/90"
            }`}>
              {netFlow >= 0 ? "+" : "−"}
              {formatCurrency(Math.abs(netFlow), { currency: "GHS" })}
            </p>
            <p className="pt-2 text-xs text-muted-foreground/60 leading-relaxed">
              Difference between deposits and withdrawals this month
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

