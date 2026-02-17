"use client";

import { Building2, Smartphone, TrendingUp, Wallet } from "lucide-react";
import { useMemo } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { PaymentAccount } from "@/lib/api/payment-accounts";

interface SectionCardsProps {
  accounts: PaymentAccount[];
}

export function SectionCards({ accounts }: SectionCardsProps) {
  const formatNumber = (n: number) => new Intl.NumberFormat().format(n);
  const stats = useMemo(() => {
    const total = accounts.length;
    const active = accounts.filter((a) => a.isActive).length;
    const banks = accounts.filter((a) => a.type === "BANK_TRANSFER").length;
    const mobileMoney = accounts.filter((a) => a.type === "MOBILE_MONEY").length;
    const inactive = total - active;

    return {
      total,
      active,
      inactive,
      banks,
      mobileMoney,
      activePercentage: total > 0 ? Math.round((active / total) * 100) : 0,
    };
  }, [accounts]);

  return (
    <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Accounts</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {formatNumber(stats.total)}
          </CardTitle>
          <CardAction>
            <Wallet className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">All payment accounts</div>
          <div className="text-muted-foreground">
            {formatNumber(stats.active)} active / {formatNumber(stats.inactive)} inactive
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Active Accounts</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {formatNumber(stats.active)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <TrendingUp />
              {stats.activePercentage}%
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Currently active</div>
          <div className="text-muted-foreground">Ready to accept deposits</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Bank Accounts</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {formatNumber(stats.banks)}
          </CardTitle>
          <CardAction>
            <Building2 className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Bank accounts</div>
          <div className="text-muted-foreground">Traditional banking accounts</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Mobile Money</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {formatNumber(stats.mobileMoney)}
          </CardTitle>
          <CardAction>
            <Smartphone className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Mobile money accounts</div>
          <div className="text-muted-foreground">MTN, Vodafone, AirtelTigo</div>
        </CardFooter>
      </Card>
    </div>
  );
}
