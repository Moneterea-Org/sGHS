"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Mail,
  Wallet,
  ChevronRight,
  User,
  Bell,
  Shield,
} from "lucide-react";
import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { userAccountQueryKeys } from "@/hooks/use-user-account";
import { walletsQueryKeys } from "@/hooks/use-wallets";
import { fiatAccountsQueryKeys } from "@/hooks/use-fiat-accounts";
import { userAccountService } from "@/services/user-account.service";
import { walletsApi } from "@/lib/api/wallets";
import { fiatAccountsApi } from "@/lib/api/fiat-accounts";
import Link from "next/link";

interface SettingsCard {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{
    className?: string;
  }>;
  href: string;
  badge?: string;
  badgeVariant?: "default" | "secondary" | "destructive" | "outline";
  isNew?: boolean;
  isComingSoon?: boolean;
  isDisabled?: boolean;
  count?: number; // Number of settings in this category
}

const settingsCards: SettingsCard[] = [
  {
    id: "profile",
    title: "Account Info",
    description:
      "View your account information and verification status.",
    icon: User,
    href: "/platform/account/profile",
    count: 1,
    isComingSoon: false,
    isDisabled: false,
  },
  {
    id: "wallets",
    title: "Wallet",
    description:
      "Manage your wallet settings and preferences for your sGHS tokens.",
    icon: Wallet,
    href: "/platform/account/wallets",
    count: 1,
    isComingSoon: false,
    isDisabled: false,
  },
  {
    id: "Fiat Accounts",
    title: "Fiat Accounts",
    description:
      "Manage your fiat accounts and preferences for your GHS tokens.",
    icon: Wallet,
    href: "/platform/account/fiat-accounts",
    count: 1,
    isComingSoon: false,
    isDisabled: false,
  },
  {
    id: "Onchain",
    title: "Onchain Settings",
    description:
      "Manage your onchain settings and preferences for your sGHS tokens.",
    icon: Wallet,
    href: "/platform/account/onchain-settings",
    count: 1,
    isComingSoon: false,
    isDisabled: false,
  },
];
interface AccountSettingsCardsProps {
  className?: string;
}
export function AccountSettingsCards({
  className
}: AccountSettingsCardsProps) {
  const queryClient = useQueryClient();

  const prefetchAccountInfo = useCallback(() => {
    void queryClient.prefetchQuery({
      queryKey: userAccountQueryKeys.account(),
      queryFn: () => userAccountService.getAccount(),
    });
  }, [queryClient]);

  const prefetchWallets = useCallback(() => {
    void queryClient.prefetchQuery({
      queryKey: walletsQueryKeys.lists(),
      queryFn: () => walletsApi.getAll(),
    });
  }, [queryClient]);

  const prefetchFiatAccounts = useCallback(() => {
    void queryClient.prefetchQuery({
      queryKey: fiatAccountsQueryKeys.list(),
      queryFn: () => fiatAccountsApi.getAll(),
    });
  }, [queryClient]);

  const getPrefetchHandlers = useCallback(
    (href: string) => {
      const handler =
        href === "/platform/account/profile"
          ? prefetchAccountInfo
          : href === "/platform/account/wallets"
            ? prefetchWallets
            : href === "/platform/account/fiat-accounts"
              ? prefetchFiatAccounts
              : undefined;

      if (!handler) return {};

      return {
        onMouseEnter: handler,
        onFocus: handler,
        onTouchStart: handler,
      };
    },
    [prefetchAccountInfo, prefetchWallets, prefetchFiatAccounts]
  );

  return <div className={cn("grid gap-4 md:grid-cols-2 lg:grid-cols-3", className)}>
      {settingsCards.map(card => {
      const isDisabled = card.isDisabled;
      const isComingSoon = card.isComingSoon;
      const isClickable = !isDisabled && !isComingSoon;
      const cardElement = <Card className={cn("group relative overflow-hidden transition-all duration-300 border-border/50", isDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:shadow-lg hover:scale-[1.02] hover:border-border")}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-lg transition-colors",
                      isDisabled
                        ? "bg-muted/50 text-muted-foreground"
                        : "bg-primary/10 text-primary group-hover:bg-primary/20"
                    )}
                  >
                    <card.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <CardTitle
                      className={cn(
                        "text-base font-semibold transition-colors",
                        isDisabled
                          ? "text-muted-foreground"
                          : "group-hover:text-primary"
                      )}
                    >
                      {card.title}
                    </CardTitle>
                    {card.count && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {card.count} settings
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {card.badge && (
                    <Badge
                      variant={card.badgeVariant || "default"}
                      className="text-xs"
                    >
                      {card.badge}
                    </Badge>
                  )}
                  {!isDisabled && (
                    <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <p
                className={cn(
                  "text-sm leading-relaxed",
                  isDisabled
                    ? "text-muted-foreground/70"
                    : "text-muted-foreground"
                )}
              >
                {card.description}
              </p>
            </CardContent>
            
            {/* Hover effect overlay - only for non-disabled cards */}
            {!isDisabled && <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />}
          </Card>;

      // Render as Link only if clickable
      if (isClickable) {
        return <Link key={card.id} href={card.href} {...getPrefetchHandlers(card.href)}>
              {cardElement}
            </Link>;
      }

      // Render as non-clickable div (disabled or coming soon)
      return <div key={card.id} className="relative">
            {cardElement}
          </div>;
    })}
    </div>;
}
