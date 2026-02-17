import { Building2, Clock, ShieldCheck, User } from "lucide-react";

import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

interface PendingKycStats {
  total: number;
  individualCount: number;
  businessCount: number;
  averageProgress: number;
}

export function SectionCards({ stats }: { stats: PendingKycStats }) {
  return (
    <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Pending KYC</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.total}
          </CardTitle>
          <CardAction>
            <Clock className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Awaiting review</div>
          <div className="text-muted-foreground">Oldest submissions first.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Individuals</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.individualCount}
          </CardTitle>
          <CardAction>
            <User className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Standard submissions</div>
          <div className="text-muted-foreground">Personal KYC checks.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Businesses</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.businessCount}
          </CardTitle>
          <CardAction>
            <Building2 className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Business verification</div>
          <div className="text-muted-foreground">Company submissions.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Average Progress</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.averageProgress}%
          </CardTitle>
          <CardAction>
            <ShieldCheck className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Review completion</div>
          <div className="text-muted-foreground">Across pending queue.</div>
        </CardFooter>
      </Card>
    </div>
  );
}
