import { TrendingUp } from "lucide-react";
import { cookies } from "next/headers";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";

import depositsData from "./_components/data.json";
import { DepositFormWrapperClient } from "./_components/deposit-form-wrapper-client";
import type { DepositsData, MobileMoneyPlatformAccount, PaymentAccount, FiatAccount } from "./_components/schema";
import { getAuthUser, serverApi } from "@/middleware/auth-middleware";
import { redirect } from "next/navigation";

export default async function Page() {
  const user = await getAuthUser();

  console.log("deposit bank page user", user);

  if (!user) {
    redirect("/auth/login");
  }

  // Fetch payment accounts from API
  let paymentAccounts: PaymentAccount[] = [];
  let defaultMobileMoneyAccount: MobileMoneyPlatformAccount | null = null;
  let apiFetchSuccess = false;
  let fiatAccounts: FiatAccount[] = [];

  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get("_sghs_userId")?.value;

    if (sessionId) {
      // Fetch platform payment accounts
      const paymentResponse = await serverApi.get("/payment-accounts", {
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
      });

      console.log("Payment accounts API response:", paymentResponse.data);
      paymentAccounts = paymentResponse.data || [];
      apiFetchSuccess = true;

      console.log("Fetched payment accounts:", paymentAccounts);

      // Find the first mobile money account and map it to MobileMoneyPlatformAccount format
      const mobileMoneyAccount = paymentAccounts.find(
        (account) => account.type === "MOBILE_MONEY"
      );

      if (mobileMoneyAccount) {
        defaultMobileMoneyAccount = {
          providerName: mobileMoneyAccount.provider,
          providerCode: mobileMoneyAccount.provider, // Use provider as providerCode
          accountName: mobileMoneyAccount.accountName,
          phoneNumber: mobileMoneyAccount.accountNumber, // Account number is phone number for mobile money
          // isActive: mobileMoneyAccount.isActive,
        };
        console.log("Default mobile money account set:", defaultMobileMoneyAccount);
      }

      // Fetch user's fiat accounts
      const fiatResponse = await serverApi.get("/fiat-accounts", {
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
      });

      console.log("Fiat accounts API response:", fiatResponse.data);
      fiatAccounts = fiatResponse.data || [];
      console.log("Fetched fiat accounts:", fiatAccounts);
    }
  } catch (error) {
    console.error("Failed to fetch accounts:", error);
    apiFetchSuccess = false;
    // Continue with empty array - form will handle gracefully
  }

  // Load data server-side - no client-side state changes
  const data = depositsData as DepositsData;

  // Get mobile money method (default for this page)
  // Note: data.json uses "mobile_money" (lowercase) but schema expects "MOBILE_MONEY" (uppercase)
  const mobileMoneyMethod = data.depositMethods.find(
    (method) => (method.id as string) === "mobile_money"
  );

  if (!mobileMoneyMethod) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <p className="text-muted-foreground">Mobile money method not available</p>
        </div>
      </div>
    );
  }

  // Map payment accounts to mobile money platform accounts format for the form
  const mobileMoneyPlatformAccounts: MobileMoneyPlatformAccount[] = paymentAccounts
    .filter((account) => account.type === "MOBILE_MONEY")
    .map((account) => ({
      providerName: account.provider,
      providerCode: account.provider,
      accountName: account.accountName,
      phoneNumber: account.accountNumber, // Account number is phone number for mobile money
      // isActive: true,
    }));

  console.log("Mapped mobile money platform accounts:", mobileMoneyPlatformAccounts);
  console.log("API fetch success:", apiFetchSuccess);

  // Update mobileMoneyMethod with fetched accounts
  // Only use API accounts if fetch was successful (even if empty)
  // Otherwise fall back to mock data
  const mobileMoneyMethodWithAccounts = {
    ...mobileMoneyMethod,
    platformAccounts: apiFetchSuccess 
      ? mobileMoneyPlatformAccounts 
      : (mobileMoneyMethod.platformAccounts || []),
  };

  console.log("Final mobileMoneyMethodWithAccounts:", mobileMoneyMethodWithAccounts);

  return (
    <div className="w-full">
      <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Card - Info */}
        <div className="lg:col-span-3 lg:sticky lg:top-24 lg:self-start lg:h-fit">
          <Card className="border-none shadow-lg">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <TrendingUp className="size-5 text-primary" />
                  Deposit Info
                </CardTitle>
                <CardDescription className="text-xs">
                  Mobile money deposit information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="size-4 text-primary" />
                    <span className="text-xs font-semibold text-primary uppercase tracking-wide">
                      No Deposit Limits
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Mobile money deposits have no daily or monthly limits. You can deposit any amount between{" "}
                    {formatCurrency(mobileMoneyMethod.minAmount, { currency: "GHS" })} and{" "}
                    {formatCurrency(mobileMoneyMethod.maxAmount, { currency: "GHS" })}.
                  </p>
                </div>

                <Separator />

                {/* <Alert className="bg-muted/30 py-2.5">
                  <CheckCircle className="size-3.5" />
                  <AlertDescription className="text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span>KYC Status:</span>
                        <Badge
                          variant={
                            data.userInfo.kycStatus === "verified"
                              ? "default"
                              : "secondary"
                          }
                          className="text-xs"
                        >
                          {data.userInfo.kycStatus}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Verification Level:</span>
                        <span className="font-medium text-xs capitalize">
                          {data.userInfo.verificationLevel}
                        </span>
                      </div>
                    </div>
                  </AlertDescription>
                </Alert> */}

                <div className="text-xs text-muted-foreground text-center pt-2">
                  <p>
                    Processing time: {mobileMoneyMethod.processingTime}
                  </p>
                  <p className="mt-1">
                    Fee:{" "}
                    {mobileMoneyMethod.fee === 0
                      ? "Free"
                      : `${formatCurrency(mobileMoneyMethod.fee, { currency: "GHS" })}`}
                  </p>
                </div>
              </CardContent>
            </Card>
        </div>

        {/* Middle Card - Deposit Form */}
        <div className="lg:col-span-6">
          {mobileMoneyMethodWithAccounts && (
            <DepositFormWrapperClient
              selectedMethod={mobileMoneyMethodWithAccounts}
              userInfo={data.userInfo}
              defaultMobileMoneyAccount={defaultMobileMoneyAccount || undefined}
              fiatAccounts={fiatAccounts}
              paymentAccounts={paymentAccounts}
            />
          )}
        </div>

        {/* Right Card - Transaction History */}
        {/* <div className="lg:col-span-3 lg:sticky lg:top-24 lg:self-start lg:h-fit">
          <DepositHistoryClient deposits={data.recentDeposits} />
        </div> */}
      </div>
    </div>
  );
}
