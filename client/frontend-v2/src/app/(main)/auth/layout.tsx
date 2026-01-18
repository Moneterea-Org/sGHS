import type { ReactNode } from "react";

import { Command } from "lucide-react";

import { APP_CONFIG } from "@/config/app-config";

export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main>
      <div className="grid h-dvh justify-center p-2 lg:grid-cols-2">
        <div className="relative order-2 hidden h-full overflow-hidden rounded-3xl bg-primary lg:flex">
          <div className="absolute inset-0">
            <div className="absolute inset-0 bg-[radial-gradient(900px_700px_at_15%_-10%,rgba(255,255,255,0.38),transparent_60%),radial-gradient(700px_500px_at_100%_10%,rgba(255,255,255,0.24),transparent_55%),linear-gradient(140deg,rgba(255,255,255,0.08)_0%,rgba(0,0,0,0.18)_100%)]" />
            <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.35)_1px,transparent_1px)] [background-size:26px_26px]" />
            <div className="absolute -top-24 -right-24 size-80 rounded-full border border-primary-foreground/20" />
            <div className="absolute -bottom-32 -left-32 size-96 rounded-full bg-primary-foreground/10 blur-3xl" />
            <div className="absolute left-12 top-1/2 size-44 -translate-y-1/2 rounded-full border border-primary-foreground/25">
              <div className="absolute inset-6 rounded-full border border-primary-foreground/25" />
              <div className="absolute inset-14 rounded-full border border-primary-foreground/20" />
            </div>
            <div className="absolute right-16 top-24 h-10 w-10 rounded-full bg-primary-foreground/20 shadow-[0_0_40px_rgba(255,255,255,0.25)] animate-pulse" />
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-primary-foreground/10 text-7xl font-semibold tracking-[0.3em] uppercase">
              sGHS
            </div>
            <div className="absolute left-10 top-[55%] -translate-y-1/2 text-primary-foreground/15 text-xs tracking-[0.4em] uppercase">
              1:1 GHS • Stable Value • Onchain
            </div>
          </div>

          <div className="absolute top-10 flex items-center gap-3 px-10 text-primary-foreground z-10">
            <div className="rounded-2xl border border-primary-foreground/20 bg-primary-foreground/10 p-3 shadow-lg backdrop-blur-sm">
              <Command className="size-8" />
            </div>
            <div className="space-y-1">
              <h1 className="font-medium text-2xl">{APP_CONFIG.name}</h1>
              <p className="text-xs uppercase tracking-[0.3em] text-primary-foreground/70">Stablecoin</p>
            </div>
          </div>

          <div className="absolute bottom-10 left-10 right-10 grid gap-4 text-primary-foreground z-10 lg:grid-cols-2">
            <div className="rounded-2xl border border-primary-foreground/20 bg-primary-foreground/10 p-5 shadow-lg backdrop-blur-sm">
              <h2 className="font-medium">Ready to move value, not volatility?</h2>
              <p className="text-sm text-primary-foreground/90">
                Create an account and mint sGHS with a steady 1:1 peg to GHS.
              </p>
            </div>
            <div className="rounded-2xl border border-primary-foreground/20 bg-primary-foreground/10 p-5 shadow-lg backdrop-blur-sm">
              <h2 className="font-medium">Need help?</h2>
              <p className="text-sm text-primary-foreground/90">
                Our team can walk you through wallets, redemptions, and limits.
              </p>
            </div>
          </div>
        </div>
        <div className="relative order-1 flex h-full">{children}</div>
      </div>
    </main>
  );
}
