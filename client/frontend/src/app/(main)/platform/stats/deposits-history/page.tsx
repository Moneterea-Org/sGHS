import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getAuthUser, serverApi } from "@/middleware/auth-middleware";
import { TransactionHistoryResponse } from "@/types/transaction-history";

import { TransactionHistoryClient } from "./_components/transaction-history-client";

export default async function TransactionHistoryPage() {
  const user = await getAuthUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Fetch transaction history from API server-side
  let initialData: TransactionHistoryResponse | null = null;
  let apiFetchSuccess = false;

  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get("_sghs_userId")?.value;

    if (sessionId) {
      // Fetch transaction history - /deposits endpoint doesn't support limit/offset
      const depositsResponse = await serverApi.get("/transactions/fiat/deposits", {
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
      });

      console.log("Deposits API response:", depositsResponse.data);
      
      // Transform deposits to transactions format
      if (depositsResponse.data?.deposits) {
        const deposits = depositsResponse.data.deposits;
        const total = depositsResponse.data.total || deposits.length;
        
        // Apply client-side pagination (limit 50, offset 0)
        const limit = 50;
        const offset = 0;
        const paginatedDeposits = deposits.slice(offset, offset + limit);
        
        initialData = {
          transactions: paginatedDeposits.map((deposit: any) => {
            // Map account type from API format (MOMO) to frontend format (MOBILE_MONEY)
            const accountType = deposit.account?.type === "MOMO" ? "MOBILE_MONEY" : deposit.account?.type || "BANK";
            
            return {
              id: deposit.id,
              type: "DEPOSIT" as const,
              amount: typeof deposit.amount === "number" ? deposit.amount.toString() : deposit.amount,
              currency: deposit.currency || "GHS",
              balanceAfter: "0",
              reference: deposit.reference || "",
              description: deposit.description || "",
              status: deposit.status === "COMPLETED" ? "COMPLETED" : 
                      deposit.status === "PENDING" ? "PENDING" :
                      deposit.status === "FAILED" ? "FAILED" :
                      deposit.status === "CANCELLED" ? "CANCELLED" : "COMPLETED",
              fiatAccount: deposit.account ? {
                name: deposit.account.accountName,
                provider: deposit.account.provider,
                type: accountType as "BANK" | "MOBILE_MONEY",
              } : undefined,
              createdAt: deposit.createdAt,
              completedAt: deposit.completedAt,
            };
          }),
          pagination: {
            total,
            limit,
            offset,
            hasMore: offset + limit < total,
          },
        };
      } else {
        initialData = null;
      }
      apiFetchSuccess = true;
      console.log("Fetched transaction history:", initialData);
    }
  } catch (error) {
    console.error("Failed to fetch transaction history:", error);
    apiFetchSuccess = false;
    // Continue with null - client component will handle gracefully
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Deposits Transaction History</h1>
          <p className="text-muted-foreground">
            View your complete deposits transaction history and activity.
          </p>
        </div>
      </div>
      <TransactionHistoryClient initialData={initialData} />
    </div>
  );
}