import { Suspense } from "react";
import { VerifyAccountClient } from "./_components/verify-account-client";

function VerifyAccountFallback() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-4">
      <div className="w-full max-w-md text-center">
        <div className="animate-pulse space-y-4">
          <div className="h-32 bg-muted rounded-lg" />
          <div className="h-8 bg-muted rounded-lg" />
          <div className="h-4 bg-muted rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<VerifyAccountFallback />}>
      <VerifyAccountClient />
    </Suspense>
  );
}
