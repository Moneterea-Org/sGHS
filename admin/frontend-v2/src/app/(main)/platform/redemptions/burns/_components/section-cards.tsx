import { Clock, Coins, Users, Wallet } from "lucide-react";

import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

interface PendingRedemptionStats {
  total: number;
  totalAmount: number;
  currency?: string;
  uniqueUsers: number;
  averageAmount: number;
  totalCryptoAmount: number;
  averageCryptoAmount: number;
}

const formatSghs = (value: number) =>
  new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

export function SectionCards({ stats }: { stats: PendingRedemptionStats }) {
  const currency = stats.currency ?? "USD";
  return (
    <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Pending & Burnt</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.total}
          </CardTitle>
          <CardAction>
            <Clock className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Pending and burnt redemptions
          </div>
          <div className="text-muted-foreground">Pending: await confirmation. Burnt: ready for payout.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Fiat Value</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {formatCurrency(stats.totalAmount, { currency })}
          </CardTitle>
          <CardAction>
            <Wallet className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Aggregate payout value
          </div>
          <div className="text-muted-foreground">Across all pending redemptions.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total sGHS</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {formatSghs(stats.totalCryptoAmount)} sGHS
          </CardTitle>
          <CardAction>
            <Coins className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Tokens ready to burn
          </div>
          <div className="text-muted-foreground">Awaiting approval.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Unique Users</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.uniqueUsers}
          </CardTitle>
          <CardAction>
            <Users className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Active redemption users
          </div>
          <div className="text-muted-foreground">Pending payout approvals.</div>
        </CardFooter>
      </Card>
    </div>
  );
}
