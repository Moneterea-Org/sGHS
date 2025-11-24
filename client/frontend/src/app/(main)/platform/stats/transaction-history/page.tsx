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
      // Fetch transaction history
          const depositsResponse = await serverApi.get("/fiat-transactions/deposits", {
            params: {
              limit: 50,
              offset: 0,
            },
            headers: {
              Cookie: `_sghs_userId=${sessionId}`,
            },
          });

          console.log("Deposits API response:", depositsResponse.data);
          
          // Transform deposits to transactions format
          if (depositsResponse.data?.deposits) {
            const deposits = depositsResponse.data.deposits;
            initialData = {
              transactions: deposits.map((deposit: any) => ({
                id: deposit.id,
                type: "DEPOSIT" as const,
                amount: typeof deposit.amount === "number" ? deposit.amount.toString() : deposit.amount,
                currency: deposit.currency,
                balanceAfter: "0",
                reference: deposit.reference,
                description: deposit.description,
                status: deposit.status,
                createdAt: deposit.createdAt,
                completedAt: deposit.completedAt,
              })),
              pagination: {
                total: depositsResponse.data.total || 0,
                limit: 50,
                offset: 0,
                hasMore: deposits.length < (depositsResponse.data.total || 0),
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
          <h1 className="text-3xl font-bold tracking-tight">Transaction History</h1>
          <p className="text-muted-foreground">
            View your complete transaction history and activity.
          </p>
        </div>
      </div>
      <TransactionHistoryClient initialData={initialData} />
    </div>
  );
}