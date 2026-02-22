"use client";

import { useEffect, useRef, useState } from "react";
import {
  Wallet as WalletIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Wallet } from "@/lib/api/wallets";
import { cn } from "@/lib/utils";

export interface ChainThemeForWallet {
  selected: { bg: string; border: string; text: string; textMuted: string };
  unselected: { bg: string; border: string; text: string; textMuted: string };
}

interface ScrollableWalletSelectorProps {
  wallets: Wallet[];
  value?: string;
  onChange: (walletId: string) => void;
  /** When set, wallet cards use this chain’s theme (wallet-style card with chain colors). */
  chainTheme?: ChainThemeForWallet | null;
}

export function ScrollableWalletSelector({
  wallets,
  value,
  onChange,
  chainTheme,
}: ScrollableWalletSelectorProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanLeft(scrollLeft > 0);
    setCanRight(scrollLeft < scrollWidth - clientWidth - 10);
  };

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;

    el.addEventListener("scroll", checkScroll);
    window.addEventListener("resize", checkScroll);

    return () => {
      el.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [wallets]);

  const scroll = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: dir === "left" ? -scrollRef.current.clientWidth : scrollRef.current.clientWidth,
      behavior: "smooth",
    });
  };

  return (
    <div className="relative w-full overflow-hidden">
      {canLeft && (
        <Button
          type="button"
          size="icon"
          variant="outline"
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-background/80 backdrop-blur-sm"
          onClick={() => scroll("left")}
        >
          <ChevronLeft className="size-4" />
        </Button>
      )}

      <div
        ref={scrollRef}
        className="
          flex gap-4 overflow-x-auto scroll-smooth pb-2
          [&::-webkit-scrollbar]:hidden
          [-ms-overflow-style:none]
          [scrollbar-width:none]
        "
      >
        {wallets.map((wallet) => {
          const isSelected = value === wallet.id;
          const last4 = wallet.address.slice(-4);
          const masked = `•••• •••• •••• ${last4}`;
          const theme = chainTheme
            ? isSelected
              ? chainTheme.selected
              : chainTheme.unselected
            : null;

          return (
            <button
              key={wallet.id}
              type="button"
              onClick={() => onChange(wallet.id)}
              className={cn(
                "relative flex-shrink-0 w-full md:w-[calc(50%-0.5rem)]",
                "overflow-hidden rounded-xl border-2 transition-all shadow-sm hover:shadow-md",
                !theme && (isSelected ? "border-primary shadow-md" : "border-border hover:border-primary/50")
              )}
              style={theme ? { borderColor: theme.border } : undefined}
            >
              <div
                className={cn(
                  "relative flex aspect-[8/5] w-full flex-col justify-between p-6",
                  !theme && (isSelected ? "bg-primary text-primary-foreground" : "bg-muted")
                )}
                style={theme ? { background: theme.bg, color: theme.text } : undefined}
              >
                <div className="flex items-start justify-between">
                  <WalletIcon
                    className={cn(
                      "size-5 sm:size-8 flex-shrink-0",
                      !theme && (isSelected ? "text-primary-foreground" : "text-muted-foreground")
                    )}
                    style={theme ? { color: theme.text } : undefined}
                  />
                  {isSelected && (
                    <div className="absolute top-2 right-2" style={theme ? { color: theme.text } : undefined}>
                      <CheckCircle2 className="size-5" />
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <p
                    className={cn(
                      "font-mono text-sm tracking-[0.15em] sm:text-lg",
                      !theme && (isSelected ? "text-primary-foreground/90" : "text-foreground/70")
                    )}
                    style={theme ? { color: theme.textMuted } : undefined}
                  >
                    {masked}
                  </p>
                </div>

                <div className="flex items-end justify-between">
                  <div className="space-y-2">
                    <p
                      className={cn(
                        "font-medium font-mono text-sm uppercase tracking-wide",
                        !theme && (isSelected ? "text-primary-foreground" : "text-foreground")
                      )}
                      style={theme ? { color: theme.text } : undefined}
                    >
                      {wallet.label || "Unnamed Wallet"}
                    </p>
                    <div className="flex gap-6">
                      {wallet.isDefault && (
                        <div>
                          <p
                            className={cn(
                              "text-[10px] uppercase tracking-wider",
                              !theme && (isSelected ? "text-primary-foreground/80" : "text-muted-foreground")
                            )}
                            style={theme ? { color: theme.textMuted } : undefined}
                          >
                            Status
                          </p>
                          <p
                            className={cn(
                              "font-mono text-xs",
                              !theme && (isSelected ? "text-primary-foreground/80" : "text-muted-foreground")
                            )}
                            style={theme ? { color: theme.textMuted } : undefined}
                          >
                            Default
                          </p>
                        </div>
                      )}
                      {wallet.verifiedAt && (
                        <div>
                          <p
                            className={cn(
                              "text-[10px] uppercase tracking-wider",
                              !theme && (isSelected ? "text-primary-foreground/80" : "text-muted-foreground")
                            )}
                            style={theme ? { color: theme.textMuted } : undefined}
                          >
                            Verified
                          </p>
                          <p
                            className={cn(
                              "font-mono text-xs",
                              !theme && (isSelected ? "text-primary-foreground/80" : "text-muted-foreground")
                            )}
                            style={theme ? { color: theme.textMuted } : undefined}
                          >
                            {new Date(wallet.verifiedAt).toLocaleDateString("en-US", {
                              month: "2-digit",
                              year: "2-digit",
                            })}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  <WalletIcon
                    className={cn(
                      "size-7 sm:size-10 flex-shrink-0 opacity-80",
                      !theme && (isSelected ? "text-primary-foreground/80" : "text-muted-foreground/60")
                    )}
                    style={theme ? { color: theme.textMuted } : undefined}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {canRight && (
        <Button
          type="button"
          size="icon"
          variant="outline"
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-background/80 backdrop-blur-sm"
          onClick={() => scroll("right")}
        >
          <ChevronRight className="size-4" />
        </Button>
      )}
    </div>
  );
}