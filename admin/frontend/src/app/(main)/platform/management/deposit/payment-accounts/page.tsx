import { paymentAccountsServerService } from "@/services/payment-accounts.server";
import { PaymentAccountsPageClient } from "./_components/payment-accounts-page-client";

export default async function Page() {
  // Fetch payment accounts data server-side on page load
  let initialPaymentAccounts: any[] = [];

  try {
    initialPaymentAccounts = await paymentAccountsServerService.getAll(
      undefined,
      true
    );
  } catch (error) {
    console.error("Failed to fetch payment accounts server-side:", error);
    // If server-side fetch fails, initialPaymentAccounts will be empty array
    // Client-side React Query will handle retry
  }

  return <PaymentAccountsPageClient initialPaymentAccounts={initialPaymentAccounts} />;
}
