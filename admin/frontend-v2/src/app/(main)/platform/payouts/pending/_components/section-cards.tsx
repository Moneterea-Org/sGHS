import { Banknote, Clock, CreditCard, Users } from "lucide-react";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export interface PendingPayoutStats {
  total: number;
  totalAmount: number;
  currency?: string;
  uniqueUsers: number;
}

export function SectionCards({ stats }: { stats: PendingPayoutStats }) {
  const currency = stats.currency ?? "GHS";
  return (
    <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Pending Payouts</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{stats.total}</CardTitle>
          <CardAction><Clock className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Awaiting processing</div>
          <div className="text-muted-foreground">Ready for approval or mark as paid.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Amount</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{formatCurrency(stats.totalAmount, { currency })}</CardTitle>
          <CardAction><CreditCard className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Aggregate value</div>
          <div className="text-muted-foreground">Across pending payouts.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Unique Recipients</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{stats.uniqueUsers}</CardTitle>
          <CardAction><Users className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Users to pay</div>
          <div className="text-muted-foreground">Pending payout approvals.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Currency</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{currency}</CardTitle>
          <CardAction><Banknote className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Payout currency</div>
          <div className="text-muted-foreground">Fiat currency.</div>
        </CardFooter>
      </Card>
    </div>
  );
}
