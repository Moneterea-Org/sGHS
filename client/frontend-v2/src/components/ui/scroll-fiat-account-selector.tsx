"use client";

import { useEffect, useRef, useState } from "react";
import { CreditCard, CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import type { FiatAccount } from "@/lib/api/fiat-accounts";
import { cn } from "@/lib/utils";

interface ScrollableFiatAccountSelectorProps {
  accounts: FiatAccount[];
  value?: string;
  onChange: (accountId: string) => void;
}

export function ScrollableFiatAccountSelector({
  accounts,
  value,
  onChange,
}: ScrollableFiatAccountSelectorProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);

  const checkScrollButtons = () => {
    if (!scrollContainerRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
    setShowLeftArrow(scrollLeft > 0);
    setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 10);
  };

  useEffect(() => {
    checkScrollButtons();
    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener("scroll", checkScrollButtons);
      window.addEventListener("resize", checkScrollButtons);
      return () => {
        container.removeEventListener("scroll", checkScrollButtons);
        window.removeEventListener("resize", checkScrollButtons);
      };
    }
  }, [accounts]);

  const scroll = (direction: "left" | "right") => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const scrollAmount = container.clientWidth;
    container.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  return (
    <div className="relative w-full overflow-hidden">
      {/* Left Scroll Button */}
      {showLeftArrow && (
        <button
          type="button"
          onClick={() => scroll("left")}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-background/80 backdrop-blur-sm border rounded-full p-2 shadow-md hover:bg-background transition-colors"
          aria-label="Scroll left"
        >
          <ChevronLeft className="size-5" />
        </button>
      )}

      {/* Scrollable Container */}
      <div
        ref={scrollContainerRef}
        className="flex gap-4 overflow-x-auto scroll-smooth pb-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
      >
        {accounts.map((account) => {
          const isSelected = value === account.id;
          const accountNumber = account.accountNumber;
          const masked = accountNumber.length > 4
            ? `${accountNumber.slice(0, 3)}-***-${accountNumber.slice(-2)}`
            : accountNumber;
          // Format account number like card number: •••• •••• •••• last4
          const accountParts = accountNumber.match(/.{1,4}/g) || [];
          const accountFormatted = accountParts.length > 0
            ? `•••• •••• •••• ${accountParts[accountParts.length - 1]}`
            : accountNumber;

          return (
            <button
              key={account.id}
              type="button"
              onClick={() => onChange(account.id)}
              className={cn(
                "relative overflow-hidden rounded-xl border-2 transition-all flex-shrink-0 w-full md:w-[calc(50%-0.5rem)]",
                isSelected
                  ? "border-primary shadow-md"
                  : "border-border hover:border-primary/50"
              )}
            >
              <div
                className={cn(
                  "relative flex aspect-[8/5] w-full flex-col justify-between overflow-hidden rounded-xl p-6",
                  isSelected ? "bg-primary" : "bg-muted"
                )}
              >
                <div className="flex items-start justify-between">
                  <CreditCard
                    className={cn(
                      "size-5 sm:size-8",
                      isSelected ? "text-primary-foreground" : "text-muted-foreground"
                    )}
                  />
                  {isSelected && (
                    <div className="absolute top-2 right-2">
                      <CheckCircle2 className="size-5 text-primary-foreground" />
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <p
                    className={cn(
                      "font-mono text-sm tracking-[0.15em] sm:text-lg",
                      isSelected
                        ? "text-primary-foreground/90"
                        : "text-foreground/70"
                    )}
                  >
                    {accountFormatted}
                  </p>
                </div>

                <div className="flex items-end justify-between">
                  <div className="space-y-2">
                    <p
                      className={cn(
                        "font-medium font-mono text-sm uppercase tracking-wide",
                        isSelected ? "text-primary-foreground" : "text-foreground"
                      )}
                    >
                      {account.accountName}
                    </p>
                    <div className="flex gap-6">
                      {account.isDefault && (
                        <div>
                          <p
                            className={cn(
                              "text-[10px] uppercase tracking-wider",
                              isSelected
                                ? "text-primary-foreground/80"
                                : "text-muted-foreground"
                            )}
                          >
                            Status
                          </p>
                          <p
                            className={cn(
                              "font-mono text-xs",
                              isSelected
                                ? "text-primary-foreground/80"
                                : "text-muted-foreground"
                            )}
                          >
                            Default
                          </p>
                        </div>
                      )}
                      <div>
                        <p
                          className={cn(
                            "text-[10px] uppercase tracking-wider",
                            isSelected
                              ? "text-primary-foreground/80"
                              : "text-muted-foreground"
                          )}
                        >
                          Type
                        </p>
                        <p
                          className={cn(
                            "font-mono text-xs",
                            isSelected
                              ? "text-primary-foreground/80"
                              : "text-muted-foreground"
                          )}
                        >
                          {account.type}
                        </p>
                      </div>
                    </div>
                  </div>
                  <CreditCard
                    className={cn(
                      "size-7 sm:size-10",
                      isSelected
                        ? "text-primary-foreground/80"
                        : "text-muted-foreground/60"
                    )}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Right Scroll Button */}
      {showRightArrow && (
        <button
          type="button"
          onClick={() => scroll("right")}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-background/80 backdrop-blur-sm border rounded-full p-2 shadow-md hover:bg-background transition-colors"
          aria-label="Scroll right"
        >
          <ChevronRight className="size-5" />
        </button>
      )}
    </div>
  );
}

