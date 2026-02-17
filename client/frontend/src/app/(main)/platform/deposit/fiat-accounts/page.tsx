import { Suspense } from "react";

import { getAuthUser } from "@/middleware/auth-middleware";
import { FiatAccountsPageClient } from "./_components/fiat-accounts-page-client";

export default async function FiatAccountsPage() {
  const user = await getAuthUser();

  if (!user) {
    return null;
  }

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <FiatAccountsPageClient
        user={{
          firstName: user.firstName,
          lastName: user.lastName,
        }}
      />
    </Suspense>
  );
}
