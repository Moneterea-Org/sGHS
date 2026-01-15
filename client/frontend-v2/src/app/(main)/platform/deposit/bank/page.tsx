import { getPaymentAccountsServer } from "@/lib/api/payment-accounts.server";
import { getDefaultFiatAccountServer } from "@/lib/api/fiat-accounts.server";
import { BankDepositFormClient } from "./_components/bank-deposit-form-client";

export default async function BankDepositPage() {
  // Fetch platform bank account and default user fiat account in parallel
  const [paymentAccounts, defaultFiatAccount] = await Promise.all([
    getPaymentAccountsServer("BANK_TRANSFER"),
    getDefaultFiatAccountServer("BANK"),
  ]);

  const platformAccount = paymentAccounts[0] || null;

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <BankDepositFormClient
        platformAccount={platformAccount}
        defaultFiatAccount={defaultFiatAccount}
        initialPaymentAccounts={paymentAccounts}
      />
    </div>
  );
}