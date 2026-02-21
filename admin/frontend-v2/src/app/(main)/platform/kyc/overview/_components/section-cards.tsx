import { Building2, CheckCircle2, Clock, ShieldCheck, TrendingUp, User, XCircle } from "lucide-react";

import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { KycStatsResponse } from "@/lib/api/kyc";

export function SectionCards({ stats }: { stats: KycStatsResponse }) {
  const combined = stats.combined;
  const standard = stats.standard;
  const business = stats.business;

  const inProgressCombined = Math.max(
    combined.total - combined.pending - combined.approved - combined.rejected,
    0,
  );

  const complianceRate =
    combined.total > 0 ? Math.round((combined.approved / combined.total) * 100) : 0;

  return (
    <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Applications</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {combined.total}
          </CardTitle>
          <CardAction>
            <ShieldCheck className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">All KYC submissions</div>
          <div className="text-muted-foreground">Across individual and business accounts.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Pending Review</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {combined.pending}
          </CardTitle>
          <CardAction>
            <Clock className="text-amber-600 size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Awaiting review</div>
          <div className="text-muted-foreground">Requires staff attention.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>In Progress</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {inProgressCombined}
          </CardTitle>
          <CardAction>
            <TrendingUp className="text-sky-500 size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Under verification</div>
          <div className="text-muted-foreground">KYC checks currently being processed.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Verified</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {combined.approved}
          </CardTitle>
          <CardAction>
            <CheckCircle2 className="text-emerald-600 size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Verified accounts</div>
          <div className="text-muted-foreground">Successfully completed KYC.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Rejected</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {combined.rejected}
          </CardTitle>
          <CardAction>
            <XCircle className="text-rose-600 size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Failed verification</div>
          <div className="text-muted-foreground">Rejected submissions.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Standard KYC</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {standard.total}
          </CardTitle>
          <CardAction>
            <User className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Individual submissions</div>
          <div className="text-muted-foreground">
            {standard.pending} pending, {standard.approved} approved
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Business KYC</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {business.total}
          </CardTitle>
          <CardAction>
            <Building2 className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Business submissions</div>
          <div className="text-muted-foreground">
            {business.pending} pending, {business.approved} approved
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Compliance Rate</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {complianceRate}%
          </CardTitle>
          <CardAction>
            <ShieldCheck className="text-emerald-500 size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Regulatory compliance</div>
          <div className="text-muted-foreground">
            Share of approved applications out of all decisions.
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}

