import { paymentAccountsServerService } from "@/services/payment-accounts.server";
import { PaymentAccountsPageClient } from "./_components/payment-accounts-page-client";

export default async function Page() {
  const initialData = await paymentAccountsServerService.getAll(undefined, true);
  const initialDataUpdatedAt = Date.now();

  return <PaymentAccountsPageClient initialData={initialData} initialDataUpdatedAt={initialDataUpdatedAt} />;
}
