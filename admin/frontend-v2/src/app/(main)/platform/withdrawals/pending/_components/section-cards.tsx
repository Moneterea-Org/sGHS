import { Banknote, Clock, CreditCard, Users } from "lucide-react";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export interface PendingWithdrawalStats {
  total: number;
  totalAmount: number;
  currency?: string;
  uniqueUsers: number;
}

export function SectionCards({ stats }: { stats: PendingWithdrawalStats }) {
  const currency = stats.currency ?? "GHS";
  return (
    <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Pending Withdrawals</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{stats.total}</CardTitle>
          <CardAction><Clock className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Awaiting approval</div>
          <div className="text-muted-foreground">Ready for admin review.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Amount</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{formatCurrency(stats.totalAmount, { currency })}</CardTitle>
          <CardAction><CreditCard className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">To be sent</div>
          <div className="text-muted-foreground">Across pending withdrawals.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Unique Users</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{stats.uniqueUsers}</CardTitle>
          <CardAction><Users className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Withdrawal requests</div>
          <div className="text-muted-foreground">Pending approvals.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Currency</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{currency}</CardTitle>
          <CardAction><Banknote className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Withdrawal currency</div>
          <div className="text-muted-foreground">Fiat.</div>
        </CardFooter>
      </Card>
    </div>
  );
}
