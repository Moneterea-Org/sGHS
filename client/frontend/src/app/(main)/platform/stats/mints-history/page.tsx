import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getAuthUser, serverApi } from "@/middleware/auth-middleware";
import { TransactionHistoryResponse } from "@/types/transaction-history";

import { TransactionHistoryClient } from "./_components/transaction-history-client";

export default async function MintsHistoryPage() {
  const user = await getAuthUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Fetch mints history from API server-side
  let initialData: TransactionHistoryResponse | null = null;
  let apiFetchSuccess = false;

  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get("_sghs_userId")?.value;

    if (sessionId) {
      // Fetch mints history - supports limit and offset
      const mintsResponse = await serverApi.get("/transactions/token/mints", {
        params: {
          limit: 50,
          offset: 0,
        },
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
      });

      console.log("Mints API response:", mintsResponse.data);
      
      // Transform mints to transactions format
      if (mintsResponse.data?.transactions) {
        const transactions = mintsResponse.data.transactions;
        const pagination = mintsResponse.data.pagination || {
          total: transactions.length,
          limit: 50,
          offset: 0,
          hasMore: false,
        };
        
        initialData = {
          transactions: transactions.map((mint: any) => {
            // Extract balance from metadata if available
            const balanceAfter = mint.metadata?.balanceAfter?.toString() || "0";
            
            return {
              id: mint.id,
              type: "DEPOSIT" as const, // MINT is treated as a deposit/inbound transaction
              amount: typeof mint.amount === "number" ? mint.amount.toString() : mint.amount,
              currency: mint.currency || "sGHS",
              balanceAfter,
              reference: mint.reference || "",
              description: mint.description || "",
              status: mint.status === "COMPLETED" ? "COMPLETED" : 
                      mint.status === "PENDING" ? "PENDING" :
                      mint.status === "FAILED" ? "FAILED" :
                      mint.status === "CANCELLED" ? "CANCELLED" : "COMPLETED",
              createdAt: mint.createdAt || mint.initiatedAt,
              completedAt: mint.confirmedAt || mint.completedAt,
            };
          }),
          pagination,
        };
      } else {
        initialData = null;
      }
      apiFetchSuccess = true;
      console.log("Fetched mints history:", initialData);
    }
  } catch (error) {
    console.error("Failed to fetch mints history:", error);
    apiFetchSuccess = false;
    // Continue with null - client component will handle gracefully
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mints Transaction History</h1>
          <p className="text-muted-foreground">
            View your complete sGHS minting transaction history and activity.
          </p>
        </div>
      </div>
      <TransactionHistoryClient initialData={initialData} />
    </div>
  );
}

