import { AlertTriangle, ShieldAlert, User, Users } from "lucide-react";

import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

interface FailedKycStats {
  total: number;
  individualCount: number;
  businessCount: number;
  topReason?: string;
}

export function SectionCards({ stats }: { stats: FailedKycStats }) {
  return (
    <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Rejected KYC</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.total}
          </CardTitle>
          <CardAction>
            <ShieldAlert className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Needs follow-up</div>
          <div className="text-muted-foreground">Rejected submissions.</div>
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
          <div className="line-clamp-1 flex gap-2 font-medium">Standard rejections</div>
          <div className="text-muted-foreground">Individual KYC declined.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Businesses</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.businessCount}
          </CardTitle>
          <CardAction>
            <Users className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Business rejections</div>
          <div className="text-muted-foreground">Corporate KYC declined.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Top Reason</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-xl text-lg line-clamp-2">
            {stats.topReason ?? "-"}
          </CardTitle>
          <CardAction>
            <AlertTriangle className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Most common rejection</div>
          <div className="text-muted-foreground">Based on recent reviews.</div>
        </CardFooter>
      </Card>
    </div>
  );
}
