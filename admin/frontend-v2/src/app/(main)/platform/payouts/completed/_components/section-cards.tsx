import { Banknote, CheckCircle, CreditCard, Users } from "lucide-react";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export interface CompletedPayoutStats {
  total: number;
  totalAmount: number;
  currency?: string;
  uniqueUsers: number;
}

export function SectionCards({ stats }: { stats: CompletedPayoutStats }) {
  const currency = stats.currency ?? "GHS";
  return (
    <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Completed Payouts</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{stats.total}</CardTitle>
          <CardAction><CheckCircle className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Successfully paid</div>
          <div className="text-muted-foreground">All time.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Paid</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{formatCurrency(stats.totalAmount, { currency })}</CardTitle>
          <CardAction><CreditCard className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Total value sent</div>
          <div className="text-muted-foreground">Across completed payouts.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Unique Recipients</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{stats.uniqueUsers}</CardTitle>
          <CardAction><Users className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Users paid</div>
          <div className="text-muted-foreground">Completed payouts.</div>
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
          <div className="text-muted-foreground">Fiat.</div>
        </CardFooter>
      </Card>
    </div>
  );
}
