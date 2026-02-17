"use client";

import { useMemo } from "react";
import { CheckCircle2, Clock, DollarSign, TrendingUp, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { FeeStructure } from "@/lib/api/fee-structures";

interface SectionCardsProps {
  feeStructures: FeeStructure[];
}

export function SectionCards({ feeStructures }: SectionCardsProps) {
  const stats = useMemo(() => {
    const total = feeStructures.length;
    const active = feeStructures.filter((f) => f.isActive).length;
    const inactive = total - active;
    const activeStructure = feeStructures.find((f) => f.isActive);
    const averageFeeRate =
      feeStructures.length > 0
        ? feeStructures.reduce((sum, f) => {
            const rate = typeof f.processingFeeRate === "string" ? parseFloat(f.processingFeeRate) : f.processingFeeRate;
            return sum + (isNaN(rate) ? 0 : rate);
          }, 0) / feeStructures.length
        : 0;

    return {
      total,
      active,
      inactive,
      activeStructure,
      averageFeeRate,
    };
  }, [feeStructures]);

  return (
    <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Structures</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.total}
          </CardTitle>
          <CardAction>
            <DollarSign className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">All fee structures</div>
          <div className="text-muted-foreground">{stats.active} active, {stats.inactive} inactive</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Active Structure</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.activeStructure ? (
              <>
                {((typeof stats.activeStructure.processingFeeRate === "string"
                  ? parseFloat(stats.activeStructure.processingFeeRate)
                  : stats.activeStructure.processingFeeRate) *
                  100).toFixed(2)}
                %
              </>
            ) : (
              "—"
            )}
          </CardTitle>
          <CardAction>
            {stats.activeStructure ? (
              <Badge variant="outline">
                <CheckCircle2 className="size-3" />
                Active
              </Badge>
            ) : (
              <Badge variant="secondary">
                <XCircle className="size-3" />
                None
              </Badge>
            )}
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {stats.activeStructure ? `Version ${stats.activeStructure.version}` : "No active structure"}
          </div>
          <div className="text-muted-foreground">
            {stats.activeStructure
              ? `Min: ${(typeof stats.activeStructure.minimumFee === "string"
                  ? parseFloat(stats.activeStructure.minimumFee)
                  : stats.activeStructure.minimumFee
                ).toFixed(2)} GHS, Max: ${(typeof stats.activeStructure.maximumFee === "string"
                  ? parseFloat(stats.activeStructure.maximumFee)
                  : stats.activeStructure.maximumFee
                ).toFixed(2)} GHS`
              : "Create a fee structure to get started"}
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Average Fee Rate</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {(stats.averageFeeRate * 100).toFixed(2)}%
          </CardTitle>
          <CardAction>
            <TrendingUp className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Across all structures</div>
          <div className="text-muted-foreground">Historical average processing fee rate</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Inactive Structures</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.inactive}
          </CardTitle>
          <CardAction>
            <Clock className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Archived structures</div>
          <div className="text-muted-foreground">Previous fee configurations</div>
        </CardFooter>
      </Card>
    </div>
  );
}
