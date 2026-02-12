"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { ComponentProps } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { BellRing, ChevronRight, LayoutDashboard } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { activeChainsQueryKeys } from "@/hooks/use-active-chains";
import { balancesQueryKeys } from "@/hooks/use-balances";
import { burnAddressesQueryKeys } from "@/hooks/use-burn-addresses";
import { depositsQueryKeys } from "@/hooks/use-deposits";
import { fiatAccountsQueryKeys } from "@/hooks/use-fiat-accounts";
import { mintsQueryKeys } from "@/hooks/use-mints";
import { redemptionsQueryKeys } from "@/hooks/use-redemptions";
import { walletsQueryKeys } from "@/hooks/use-wallets";
import { balancesApi } from "@/lib/api/balances";
import { blockchainConfigApi } from "@/lib/api/blockchain-config";
import { depositsApi } from "@/lib/api/deposits";
import { fiatAccountsApi } from "@/lib/api/fiat-accounts";
import { mintsApi } from "@/lib/api/mints";
import { paymentAccountsApi } from "@/lib/api/payment-accounts";
import { redeemsApi } from "@/lib/api/redeems";
import { walletsApi } from "@/lib/api/wallets";
import type { NavGroup, NavMainItem } from "@/navigation/sidebar/sidebar-items";
import { paymentAccountsQueryKeys } from "@/hooks/use-payment-accounts";

interface NavMainProps {
  readonly items: readonly NavGroup[];
}

const IsComingSoon = () => (
  <span className="ml-auto rounded-md bg-gray-200 px-2 py-1 text-xs dark:text-gray-800">Soon</span>
);

type LinkHandlers = Pick<ComponentProps<typeof Link>, "onMouseEnter" | "onFocus" | "onTouchStart">;

const NavItemExpanded = ({
  item,
  isActive,
  isSubmenuOpen,
  getLinkHandlers,
}: {
  item: NavMainItem;
  isActive: (url: string, subItems?: NavMainItem["subItems"]) => boolean;
  isSubmenuOpen: (subItems?: NavMainItem["subItems"]) => boolean;
  getLinkHandlers?: (url: string) => LinkHandlers;
}) => {
  return (
    <Collapsible key={item.title} asChild defaultOpen={isSubmenuOpen(item.subItems)} className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          {item.subItems ? (
            <SidebarMenuButton
              disabled={item.comingSoon}
              isActive={isActive(item.url, item.subItems)}
              tooltip={item.title}
            >
              {item.icon && <item.icon />}
              <span>{item.title}</span>
              {item.comingSoon && <IsComingSoon />}
              <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
            </SidebarMenuButton>
          ) : (
            <SidebarMenuButton
              asChild
              aria-disabled={item.comingSoon}
              isActive={isActive(item.url)}
              tooltip={item.title}
            >
              <Link
                prefetch={false}
                href={item.url}
                target={item.newTab ? "_blank" : undefined}
                {...getLinkHandlers?.(item.url)}
              >
                {item.icon && <item.icon />}
                <span>{item.title}</span>
                {item.comingSoon && <IsComingSoon />}
              </Link>
            </SidebarMenuButton>
          )}
        </CollapsibleTrigger>
        {item.subItems && (
          <CollapsibleContent>
            <SidebarMenuSub>
              {item.subItems.map((subItem) => (
                <SidebarMenuSubItem key={subItem.title}>
                  <SidebarMenuSubButton aria-disabled={subItem.comingSoon} isActive={isActive(subItem.url)} asChild>
                    <Link
                      prefetch={false}
                      href={subItem.url}
                      target={subItem.newTab ? "_blank" : undefined}
                      {...getLinkHandlers?.(subItem.url)}
                    >
                      {subItem.icon && <subItem.icon />}
                      <span>{subItem.title}</span>
                      {subItem.comingSoon && <IsComingSoon />}
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              ))}
            </SidebarMenuSub>
          </CollapsibleContent>
        )}
      </SidebarMenuItem>
    </Collapsible>
  );
};

const NavItemCollapsed = ({
  item,
  isActive,
  getLinkHandlers,
}: {
  item: NavMainItem;
  isActive: (url: string, subItems?: NavMainItem["subItems"]) => boolean;
  getLinkHandlers?: (url: string) => LinkHandlers;
}) => {
  return (
    <SidebarMenuItem key={item.title}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            disabled={item.comingSoon}
            tooltip={item.title}
            isActive={isActive(item.url, item.subItems)}
          >
            {item.icon && <item.icon />}
            <span>{item.title}</span>
            <ChevronRight />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-50 space-y-1" side="right" align="start">
          {item.subItems?.map((subItem) => (
            <DropdownMenuItem key={subItem.title} asChild>
              <SidebarMenuSubButton
                key={subItem.title}
                asChild
                className="focus-visible:ring-0"
                aria-disabled={subItem.comingSoon}
                isActive={isActive(subItem.url)}
              >
                <Link
                  prefetch={false}
                  href={subItem.url}
                  target={subItem.newTab ? "_blank" : undefined}
                  {...getLinkHandlers?.(subItem.url)}
                >
                  {subItem.icon && <subItem.icon className="[&>svg]:text-sidebar-foreground" />}
                  <span>{subItem.title}</span>
                  {subItem.comingSoon && <IsComingSoon />}
                </Link>
              </SidebarMenuSubButton>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  );
};

export function NavMain({ items }: NavMainProps) {
  const [mounted, setMounted] = useState(false);
  // All hooks must be called before any conditional returns to follow Rules of Hooks
  const path = usePathname();
  const { state, isMobile } = useSidebar();
  const queryClient = useQueryClient();

  // Prevent hydration mismatch by only rendering after client-side mount
  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchActiveChains = useCallback(async () => {
    const response = await walletsApi.getActiveChains();
    return response.chains.filter((chain) => chain.isActive);
  }, []);

  const fetchActiveBurnAddresses = useCallback(async () => {
    const addresses = await blockchainConfigApi.getBurnAddresses();
    return addresses.filter((addr) => addr.isActive);
  }, []);

  const prefetchDepositsHistory = useCallback(() => {
    void queryClient.prefetchQuery({
      queryKey: depositsQueryKeys.list(),
      queryFn: () => depositsApi.getAll(),
    });
  }, [queryClient]);

  const prefetchMintsHistory = useCallback(() => {
    void queryClient.prefetchQuery({
      queryKey: mintsQueryKeys.list(),
      queryFn: () => mintsApi.getAll(),
    });
  }, [queryClient]);

  const prefetchRedemptionsHistory = useCallback(() => {
    void queryClient.prefetchQuery({
      queryKey: redemptionsQueryKeys.list(),
      queryFn: () => redeemsApi.getAll({}),
    });
  }, [queryClient]);

  const prefetchMintPage = useCallback(() => {
    void Promise.all([
      queryClient.prefetchQuery({
        queryKey: balancesQueryKeys.current(),
        queryFn: () => balancesApi.getBalances(),
      }),
      queryClient.prefetchQuery({
        queryKey: activeChainsQueryKeys.lists(),
        queryFn: fetchActiveChains,
      }),
      queryClient.prefetchQuery({
        queryKey: walletsQueryKeys.lists(),
        queryFn: () => walletsApi.getAll(),
      }),
      queryClient.prefetchQuery({
        queryKey: fiatAccountsQueryKeys.default("BANK"),
        queryFn: () => fiatAccountsApi.getDefault("BANK"),
      }),
    ]);
  }, [fetchActiveChains, queryClient]);

  const prefetchRedeemPage = useCallback(() => {
    void Promise.all([
      queryClient.prefetchQuery({
        queryKey: balancesQueryKeys.current(),
        queryFn: () => balancesApi.getBalances(),
      }),
      queryClient.prefetchQuery({
        queryKey: activeChainsQueryKeys.lists(),
        queryFn: fetchActiveChains,
      }),
      queryClient.prefetchQuery({
        queryKey: walletsQueryKeys.lists(),
        queryFn: () => walletsApi.getAll(),
      }),
      queryClient.prefetchQuery({
        queryKey: fiatAccountsQueryKeys.list(),
        queryFn: () => fiatAccountsApi.getAll(),
      }),
      queryClient.prefetchQuery({
        queryKey: burnAddressesQueryKeys.lists(),
        queryFn: fetchActiveBurnAddresses,
      }),
    ]);
  }, [fetchActiveBurnAddresses, fetchActiveChains, queryClient]);

  const prefetchBankDepositPage = useCallback(() => {
    void Promise.all([
      queryClient.prefetchQuery({
        queryKey: paymentAccountsQueryKeys.list("BANK_TRANSFER"),
        queryFn: () => paymentAccountsApi.getAll("BANK_TRANSFER"),
      }),
      queryClient.prefetchQuery({
        queryKey: fiatAccountsQueryKeys.default("BANK"),
        queryFn: async () => {
          try {
            return await fiatAccountsApi.getDefault("BANK");
          } catch {
            // Silently handle 404s - no default account exists (expected, not an error)
            return null;
          }
        },
      }),
    ]).catch(() => {
      // Silently handle any errors during prefetch
    });
  }, [queryClient]);

  const prefetchMobileMoneyDepositPage = useCallback(() => {
    void Promise.all([
      queryClient.prefetchQuery({
        queryKey: paymentAccountsQueryKeys.list("MOBILE_MONEY"),
        queryFn: () => paymentAccountsApi.getAll("MOBILE_MONEY"),
      }),
      queryClient.prefetchQuery({
        queryKey: fiatAccountsQueryKeys.default("MOMO"),
        queryFn: async () => {
          try {
            return await fiatAccountsApi.getDefault("MOMO");
          } catch {
            // Silently handle 404s - no default account exists (expected, not an error)
            return null;
          }
        },
      }),
    ]).catch(() => {
      // Silently handle any errors during prefetch
    });
  }, [queryClient]);

  const getLinkHandlers = useCallback(
    (url: string): LinkHandlers => {
      const handler =
        url === "/platform/stats/deposits-history"
          ? prefetchDepositsHistory
          : url === "/platform/stats/mints-history"
            ? prefetchMintsHistory
            : url === "/platform/stats/redemptions-history"
              ? prefetchRedemptionsHistory
              : url === "/platform/mint"
                ? prefetchMintPage
                : url === "/platform/redeem"
                  ? prefetchRedeemPage
                  : url === "/platform/deposit/bank"
                    ? prefetchBankDepositPage
                    : url === "/platform/deposit/mobile-money"
                      ? prefetchMobileMoneyDepositPage
                  : undefined;

      if (!handler) return {};

      return {
        onMouseEnter: handler,
        onFocus: handler,
        onTouchStart: handler,
      };
    },
    [
      prefetchDepositsHistory,
      prefetchMintsHistory,
      prefetchRedemptionsHistory,
      prefetchMintPage,
      prefetchRedeemPage,
      prefetchBankDepositPage,
      prefetchMobileMoneyDepositPage,
    ]
  );

  const isItemActive = (url: string, subItems?: NavMainItem["subItems"]) => {
    if (subItems?.length) {
      return subItems.some((sub) => path.startsWith(sub.url));
    }
    return path === url;
  };

  const isSubmenuOpen = (subItems?: NavMainItem["subItems"]) => {
    return subItems?.some((sub) => path.startsWith(sub.url)) ?? false;
  };

  // Return empty fragment during SSR to prevent hydration mismatch
  if (!mounted) {
    return null;
  }

  return (
    <>
      <SidebarGroup>
        <SidebarGroupContent className="flex flex-col gap-2">
          <SidebarMenu>
            <SidebarMenuItem className="flex items-center gap-2">
              <SidebarMenuButton
                asChild
                tooltip="Dashboard"
                className="min-w-8 bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
                isActive={path === "/platform/dashboard"}
              >
                <Link prefetch={false} href="/platform/dashboard">
                  <LayoutDashboard />
                  <span>Dashboard</span>
                </Link>
              </SidebarMenuButton>
              <Button
                size="icon"
                className="h-9 w-9 shrink-0 group-data-[collapsible=icon]:opacity-0"
                variant="outline"
              >
                <BellRing />
                <span className="sr-only">Notifications</span>
              </Button>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
      {items.map((group) => (
        <SidebarGroup key={group.id}>
          {group.label && (
            <SidebarGroupLabel className={group.labelClassName}>
              {group.label}
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent className="flex flex-col gap-2">
            <SidebarMenu>
              {group.items.map((item) => {
                if (state === "collapsed" && !isMobile) {
                  // If no subItems, just render the button as a link
                  if (!item.subItems) {
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          aria-disabled={item.comingSoon}
                          tooltip={item.title}
                          isActive={isItemActive(item.url)}
                        >
                        <Link
                          prefetch={false}
                          href={item.url}
                          target={item.newTab ? "_blank" : undefined}
                          {...getLinkHandlers(item.url)}
                        >
                          {item.icon && <item.icon />}
                          <span>{item.title}</span>
                        </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  }
                  // Otherwise, render the dropdown as before
                  return (
                    <NavItemCollapsed
                      key={item.title}
                      item={item}
                      isActive={isItemActive}
                      getLinkHandlers={getLinkHandlers}
                    />
                  );
                }
                // Expanded view
                return (
                  <NavItemExpanded
                    key={item.title}
                    item={item}
                    isActive={isItemActive}
                    isSubmenuOpen={isSubmenuOpen}
                    getLinkHandlers={getLinkHandlers}
                  />
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  );
}
