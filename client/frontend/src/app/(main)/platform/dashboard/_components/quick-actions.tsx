"use client";

import { ArrowDown, ArrowUp, RefreshCw, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export function QuickActions() {
  const actions = [
    {
      title: "Deposit",
      icon: ArrowDown,
      href: "/platform/deposits",
    },
    {
      title: "Withdraw",
      icon: ArrowUp,
      href: "/platform/withdraw",
    },
    {
      title: "Redeem",
      icon: RefreshCw,
      href: "/platform/redeem",
    },
    {
      title: "Exchange",
      icon: ArrowLeftRight,
      href: "/platform/exchange",
    },
  ];

  return (
    <section className="space-y-8">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-muted-foreground/60">
          Quick Actions
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        {actions.map((action, index) => {
          const Icon = action.icon;
          const isPrimary = action.title === "Deposit";
          
          return (
            <Link 
              key={action.title} 
              href={action.href}
              prefetch={true}
              className="group"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <Button
                variant={isPrimary ? "default" : "outline"}
                size="lg"
                className={`h-14 gap-3 px-7 border-border/50 bg-background font-light transition-all duration-300 hover:scale-[1.02] hover:shadow-sm ${
                  isPrimary 
                    ? "bg-primary hover:bg-primary/90 shadow-sm" 
                    : "hover:bg-accent/50"
                }`}
              >
                <Icon className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" />
                <span>{action.title}</span>
              </Button>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
