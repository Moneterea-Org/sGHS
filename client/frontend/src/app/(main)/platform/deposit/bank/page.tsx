import { cookies } from "next/headers";

import { DepositFormWrapperClient } from "./_components/deposit-form-wrapper-client";
import type {
  DepositMethodType,
  PlatformAccount,
  PaymentAccount,
  FiatAccount,
  UserInfo,
} from "./_components/schema";
import { getAuthUser, serverApi } from "@/middleware/auth-middleware";
import { UserLimits } from "@/types/limits";
import { redirect } from "next/navigation";
import { Separator } from "@/components/ui/separator";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";
import { CardDescription } from "@/components/ui/card";
import { CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export default async function Page() {
  const user = await getAuthUser();

  console.log("deposit bank page user", user);

  if (!user) {
    redirect("/auth/login");
  }

  // Fetch payment accounts from API
  let paymentAccounts: PaymentAccount[] = [];
  let defaultBankAccount: PlatformAccount | null = null;
  let apiFetchSuccess = false;
  let fiatAccounts: FiatAccount[] = [];
  let limitsData: UserLimits | null = null;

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

      // Find the first bank account and map it to PlatformAccount format
      const bankAccount = paymentAccounts.find(
        (account) => account.type === "BANK_TRANSFER",
      );

      if (bankAccount) {
        defaultBankAccount = {
          bankName: bankAccount.provider,
          bankCode: bankAccount.provider, // Use provider as bankCode
          accountName: bankAccount.accountName,
          accountNumber: bankAccount.accountNumber,
          branchCode: "", // Not provided by API
          isActive: true,
        };
        console.log("Default bank account set:", defaultBankAccount);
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

      // Fetch user limits
      const limitsResponse = await serverApi.get("/limits", {
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
      });

      if (limitsResponse.data) {
        limitsData = limitsResponse.data;
      }
    }
  } catch (error) {
    console.error("Failed to fetch accounts or limits:", error);
    apiFetchSuccess = false;
    // Continue with empty array - form will handle gracefully
  }

  // Create hardcoded bank transfer method
  const bankMethod: DepositMethodType = {
    id: "BANK_TRANSFER",
    name: "Bank Transfer",
    description: "Transfer to sGHS platform bank account",
    icon: "Building2",
    isActive: true,
    minAmount: 1000,
    maxAmount: 100000000000000,
    fee: 0,
    processingTime: "1-3 business days",
    kycRequired: true,
    platformAccounts: [],
  };

  // Map payment accounts to platform accounts format for the form
  const platformAccounts: PlatformAccount[] = paymentAccounts
    .filter((account) => account.type === "BANK_TRANSFER")
    .map((account) => ({
      bankName: account.provider,
      bankCode: account.provider,
      accountName: account.accountName,
      accountNumber: account.accountNumber,
      branchCode: "",
      isActive: true,
    }));

  console.log("Mapped platform accounts:", platformAccounts);
  console.log("API fetch success:", apiFetchSuccess);

  // Update bankMethod with fetched accounts
  const bankMethodWithAccounts = {
    ...bankMethod,
    platformAccounts: apiFetchSuccess ? platformAccounts : [],
  };

  // Construct userInfo from limits data with proper typing
  const userInfo: UserInfo = {
    kycStatus: "verified", // TODO: Fetch from user profile if needed
    dailyLimit: limitsData ? parseFloat(limitsData.dailyMintLimit || "0") : 0,
    remainingDailyLimit: limitsData
      ? parseFloat(limitsData.dailyMintRemaining?.toString() || "0")
      : 0,
    monthlyLimit: limitsData
      ? parseFloat(limitsData.monthlyMintLimit || "0")
      : 0,
    remainingMonthlyLimit: limitsData
      ? parseFloat(limitsData.monthlyMintRemaining?.toString() || "0")
      : 0,
    tier: "gold", // TODO: Fetch from user profile if needed
    verificationLevel: "full", // TODO: Fetch from user profile if needed
    minimumDeposit: limitsData
      ? parseFloat(limitsData.minimumDeposit?.toString() || "0")
      : 0,
  };

  // return (
  //   <div className="w-full">
  //     <div className="w-full max-w-xl mx-auto">
  //       <DepositFormWrapperClient
  //         selectedMethod={bankMethodWithAccounts}
  //         userInfo={userInfo}
  //         defaultBankAccount={defaultBankAccount || undefined}
  //         fiatAccounts={fiatAccounts}
  //         paymentAccounts={paymentAccounts}
  //       />
  //     </div>
  //   </div>
  // );
  console.log("Final bankMethodWithAccounts:", bankMethodWithAccounts);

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
                  {userInfo.minimumDeposit ? (
                    <>
                      The minimum deposit amount is{" "}
                      {formatCurrency(userInfo.minimumDeposit, {
                        currency: "GHS",
                      })}{" "}
                      per transaction.
                    </>
                  ) : (
                    <>
                      Bank transfer deposits. You can deposit any amount starting from{" "}
                      {formatCurrency(bankMethod.minAmount, {
                        currency: "GHS",
                      })}{" "}
                      per transaction.
                    </>
                  )}
                </p>
              </div>

              <Separator />

              <div className="text-xs text-muted-foreground text-center pt-2">
                <p>Processing time: {bankMethod.processingTime}</p>
                <p className="mt-1">
                  Fee:{" "}
                  {bankMethod.fee === 0
                    ? "Free"
                    : `${formatCurrency(bankMethod.fee, { currency: "GHS" })}`}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Middle Card - Deposit Form */}
        <div className="lg:col-span-6">
          {bankMethodWithAccounts && (
            <DepositFormWrapperClient
              selectedMethod={bankMethodWithAccounts}
              userInfo={userInfo}
              defaultBankAccount={defaultBankAccount || undefined}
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
