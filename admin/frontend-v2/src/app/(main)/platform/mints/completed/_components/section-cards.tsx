import { CheckCircle, Coins, CreditCard, Users } from "lucide-react";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export interface CompletedMintStats {
  total: number;
  totalAmount: number;
  currency?: string;
  uniqueUsers: number;
  totalCryptoAmount: number;
}

const formatSghs = (v: number) =>
  new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);

export function SectionCards({ stats }: { stats: CompletedMintStats }) {
  const currency = stats.currency ?? "GHS";
  return (
    <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Completed Mints</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{stats.total}</CardTitle>
          <CardAction><CheckCircle className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Successfully minted</div>
          <div className="text-muted-foreground">All time.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Fiat Value</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{formatCurrency(stats.totalAmount, { currency })}</CardTitle>
          <CardAction><CreditCard className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Deposit value</div>
          <div className="text-muted-foreground">Across completed mints.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total sGHS Minted</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{formatSghs(stats.totalCryptoAmount)} sGHS</CardTitle>
          <CardAction><Coins className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Tokens issued</div>
          <div className="text-muted-foreground">On chain.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Unique Users</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">{stats.uniqueUsers}</CardTitle>
          <CardAction><Users className="text-muted-foreground size-4" /></CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Users minted</div>
          <div className="text-muted-foreground">Completed requests.</div>
        </CardFooter>
      </Card>
    </div>
  );
}
