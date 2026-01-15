import { getPaymentAccountsServer } from "@/lib/api/payment-accounts.server";
import { getDefaultFiatAccountServer } from "@/lib/api/fiat-accounts.server";
import { MobileMoneyDepositFormClient } from "./_components/mobile-money-deposit-form-client";

export default async function MobileMoneyDepositPage() {
  // Fetch platform mobile money account and default user fiat account in parallel
  const [paymentAccounts, defaultFiatAccount] = await Promise.all([
    getPaymentAccountsServer("MOBILE_MONEY"),
    getDefaultFiatAccountServer("MOMO"),
  ]);

  const platformAccount = paymentAccounts[0] || null;

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <MobileMoneyDepositFormClient
        platformAccount={platformAccount}
        defaultFiatAccount={defaultFiatAccount}
        initialPaymentAccounts={paymentAccounts}
      />
    </div>
  );
}