import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getAuthUser, serverApi } from "@/middleware/auth-middleware";
import { TransactionHistoryResponse } from "@/types/transaction-history";

import { TransactionHistoryClient } from "./_components/transaction-history-client";

export default async function RedemptionHistoryPage() {
  const user = await getAuthUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Fetch redemption history from API server-side
  let initialData: TransactionHistoryResponse | null = null;
  let apiFetchSuccess = false;

  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get("_sghs_userId")?.value;

    if (sessionId) {
      // Fetch redemption history - endpoint only accepts optional status parameter
      const redemptionsResponse = await serverApi.get("/transactions/redeem/redemptions", {
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
      });

      console.log("Redemptions API response:", redemptionsResponse.data);
      
      // Transform redemptions to transactions format
      if (redemptionsResponse.data?.redemptions) {
        const redemptions = redemptionsResponse.data.redemptions;
        const total = redemptionsResponse.data.total || redemptions.length;
        
        // Apply client-side pagination (limit 50, offset 0)
        const limit = 50;
        const offset = 0;
        const paginatedRedemptions = redemptions.slice(offset, offset + limit);
        
        initialData = {
          transactions: paginatedRedemptions.map((redemption: any) => {
            // Map account type from API format (MOMO) to frontend format (MOBILE_MONEY)
            const accountType = redemption.fiatAccount?.type === "MOMO" 
              ? "MOBILE_MONEY" 
              : redemption.fiatAccount?.type || "BANK";
            
            return {
              id: redemption.id,
              type: "WITHDRAWAL" as const, // Redemption is treated as a withdrawal/outbound transaction
              amount: typeof redemption.cryptoAmount === "number" 
                ? redemption.cryptoAmount.toString() 
                : redemption.cryptoAmount,
              currency: "sGHS", // Redemptions are always in sGHS
              balanceAfter: "0", // Not provided in redemptions response
              reference: redemption.payoutReference || redemption.id,
              description: redemption.description || `Redemption: ${redemption.cryptoAmount} sGHS`,
              status: redemption.status === "COMPLETED" ? "COMPLETED" : 
                      redemption.status === "PENDING" ? "PENDING" :
                      redemption.status === "FAILED" ? "FAILED" :
                      redemption.status === "CANCELLED" ? "CANCELLED" : "COMPLETED",
              fiatAccount: redemption.fiatAccount ? {
                name: redemption.fiatAccount.accountName,
                provider: redemption.fiatAccount.provider,
                type: accountType as "BANK" | "MOBILE_MONEY",
              } : undefined,
              createdAt: redemption.createdAt || redemption.receivedAt,
              completedAt: redemption.completedAt || redemption.burnedAt,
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
      console.log("Fetched redemption history:", initialData);
    }
  } catch (error) {
    console.error("Failed to fetch redemption history:", error);
    apiFetchSuccess = false;
    // Continue with null - client component will handle gracefully
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Redemption Transaction History</h1>
          <p className="text-muted-foreground">
            View your complete sGHS redemption transaction history and activity.
          </p>
        </div>
      </div>
      <TransactionHistoryClient initialData={initialData} />
    </div>
  );
}

