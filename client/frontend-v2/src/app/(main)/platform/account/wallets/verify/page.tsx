"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { walletsApi } from "@/lib/api/wallets";
import { walletsQueryKeys } from "@/hooks/use-wallets";
import { useQueryClient } from "@tanstack/react-query";
import { ErrorHandler } from "@/lib/errors/handler";

export default function WalletVerifyPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const ran = useRef(false);

  useEffect(() => {
    const walletId = searchParams.get("walletId");
    const token = searchParams.get("token");

    if (ran.current) return;
    if (!walletId || !token) {
      setStatus("error");
      setErrorMessage("Invalid verification link. Missing wallet or token.");
      return;
    }

    ran.current = true;

    walletsApi
      .verify(walletId, { verificationToken: token })
      .then(() => {
        queryClient.invalidateQueries({ queryKey: walletsQueryKeys.lists() });
        toast.success("Wallet Verified", {
          description: "Your wallet has been verified successfully.",
        });
        setStatus("success");
        router.replace("/platform/account/wallets");
      })
      .catch((error: unknown) => {
        const apiError = ErrorHandler.parseApiError(error);
        const message = ErrorHandler.getUserMessage(apiError);
        setErrorMessage(message);
        setStatus("error");
        toast.error("Verification Failed", { description: message });
        ErrorHandler.logError(apiError, { action: "verify_wallet_link" });
      });
  }, [searchParams, router, queryClient]);

  if (status === "verifying") {
    return (
      <div className="@container/main flex min-h-[200px] flex-col items-center justify-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <p className="text-muted-foreground text-sm">Verifying your wallet…</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="@container/main flex min-h-[200px] flex-col items-center justify-center gap-4 px-4">
        <p className="text-center text-destructive text-sm">{errorMessage}</p>
        <a
          href="/platform/account/wallets"
          className="text-primary hover:underline text-sm"
        >
          Back to Wallets
        </a>
      </div>
    );
  }

  return (
    <div className="@container/main flex min-h-[200px] flex-col items-center justify-center gap-4">
      <p className="text-muted-foreground text-sm">Redirecting to wallets…</p>
    </div>
  );
}
