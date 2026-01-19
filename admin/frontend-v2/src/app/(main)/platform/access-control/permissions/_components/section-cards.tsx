import { AlertTriangle, Shield, ShieldCheck, ShieldX } from "lucide-react";

import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

interface PermissionStats {
  total: number;
  active: number;
  inactive: number;
  deprecated: number;
  high: number;
  medium: number;
  low: number;
}

export function SectionCards({ stats }: { stats: PermissionStats }) {
  return (
    <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Permissions</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.total}
          </CardTitle>
          <CardAction>
            <Shield className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {stats.high} high risk, {stats.medium} medium risk
          </div>
          <div className="text-muted-foreground">
            {stats.low} low risk, {stats.deprecated} deprecated
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Active Permissions</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.active}
          </CardTitle>
          <CardAction>
            <ShieldCheck className="text-emerald-600 size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Available for assignment
          </div>
          <div className="text-muted-foreground">Active permissions are enforced by guards.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Inactive Permissions</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.inactive}
          </CardTitle>
          <CardAction>
            <ShieldX className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Temporarily disabled
          </div>
          <div className="text-muted-foreground">Re-activate to restore access.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>High Risk</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.high}
          </CardTitle>
          <CardAction>
            <AlertTriangle className="text-rose-600 size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Review privileged access
          </div>
          <div className="text-muted-foreground">Monitor usage and assignments.</div>
        </CardFooter>
      </Card>
    </div>
  );
}
