import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getAuthUser } from "@/middleware/auth-middleware";
import { Separator } from "@/components/ui/separator";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

import { DepositFormWrapperClient } from "./_components/deposit-form-wrapper-client";

/**
 * Deposit Bank Page - Static Shell + Client Data Fetching
 * 
 * Renders static shell immediately, then form component fetches data using React Query.
 * This provides faster initial page load and better perceived performance.
 */
export default async function Page() {
  // Only check auth - no data fetching on server
  const user = await getAuthUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Static info - no data needed
  const bankMethod = {
    minAmount: 1000,
    processingTime: "1-3 business days",
    fee: 0,
  };

  // Render static shell immediately - form component will fetch data client-side
  return (
    <div className="w-full">
      <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Card - Info (Static) */}
        <div className="lg:col-span-3 lg:sticky lg:top-24 lg:self-start lg:h-fit">
          <Card className="border-none shadow-lg">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <TrendingUp className="size-5 text-primary" />
                Deposit Info
              </CardTitle>
              <CardDescription className="text-xs">
                Bank transfer deposit information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="size-4 text-primary" />
                  <span className="text-xs font-semibold text-primary uppercase tracking-wide">
                    Deposit Limits
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                      Bank transfer deposits. You can deposit any amount starting from{" "}
                      {formatCurrency(bankMethod.minAmount, {
                        currency: "GHS",
                      })}{" "}
                      per transaction.
                </p>
              </div>

              <Separator />

              <div className="text-xs text-muted-foreground text-center pt-2">
                <p>Processing time: {bankMethod.processingTime}</p>
                <p className="mt-1">
                  Fee: {bankMethod.fee === 0 ? "Free" : `${formatCurrency(bankMethod.fee, { currency: "GHS" })}`}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Middle Card - Deposit Form (Fetches data client-side) */}
        <div className="lg:col-span-6">
          <Suspense
            fallback={
              <div className="space-y-6">
                <Skeleton className="h-10 w-48" />
                <Skeleton className="h-96 w-full" />
              </div>
            }
          >
            <DepositFormWrapperClient />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
