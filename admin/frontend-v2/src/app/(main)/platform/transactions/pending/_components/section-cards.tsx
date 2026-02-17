import { Clock, CreditCard, Users, Wallet } from "lucide-react";

import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

interface PendingDepositStats {
  total: number;
  totalAmount: number;
  currency?: string;
  uniqueUsers: number;
  averageAmount: number;
}

export function SectionCards({ stats }: { stats: PendingDepositStats }) {
  const currency = stats.currency ?? "USD";
  return (
    <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Pending Deposits</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.total}
          </CardTitle>
          <CardAction>
            <Clock className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Awaiting manual confirmation
          </div>
          <div className="text-muted-foreground">Track deposits needing review.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Amount</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {formatCurrency(stats.totalAmount, { currency })}
          </CardTitle>
          <CardAction>
            <Wallet className="text-emerald-600 size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Total pending value
          </div>
          <div className="text-muted-foreground">Across all pending deposit requests.</div>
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
            Distinct depositors
          </div>
          <div className="text-muted-foreground">Users with pending deposits.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Average Amount</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {formatCurrency(stats.averageAmount, { currency })}
          </CardTitle>
          <CardAction>
            <CreditCard className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Typical pending deposit size
          </div>
          <div className="text-muted-foreground">Helps prioritize review queues.</div>
        </CardFooter>
      </Card>
    </div>
  );
}
