"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function PostLoginPage() {
  const router = useRouter();

  useEffect(() => {
    router.prefetch("/platform/dashboard");
  }, [router]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      router.replace("/platform/dashboard");
    });
    return () => cancelAnimationFrame(frame);
  }, [router]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
      <div className="space-y-1">
        <p className="text-sm font-medium">Preparing your dashboard</p>
        <p className="text-xs text-muted-foreground">Fetching latest balances and activity</p>
      </div>
    </div>
  );
}
