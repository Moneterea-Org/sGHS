import { Suspense } from "react";

import VerifyAccount from "../_components/verify-account";

import { getContentByPath } from "@/lib/content";

function VerifyAccountLoading() {
  return (
    <div className="flex h-dvh items-center justify-center">
      <p className="p-10 text-center">{getContentByPath("pages.verifyAccount.loading")}</p>
    </div>
  );
}

export default function VerifyAccountPage() {
  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm md:max-w-4xl">
        <Suspense fallback={<VerifyAccountLoading />}>
          <VerifyAccount />
        </Suspense>
      </div>
    </div>
  );
}
