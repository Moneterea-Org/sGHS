"use client";

import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { ClientListItem } from "@/lib/api/clients";
import { formatCurrency } from "@/lib/utils";

interface ManageLimitsDialogProps {
  client: ClientListItem;
  children: ReactNode;
}

const formatLimit = (value?: number | null) => {
  if (typeof value !== "number") return "-";
  return formatCurrency(value, { currency: "GHS" });
};

export function ManageLimitsDialog({ client, children }: ManageLimitsDialogProps) {
  const limits = client.transactionLimits;
  const tierLabel = client.kycLevel ?? "N/A";

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Manage limits</DialogTitle>
          <DialogDescription>
            Limits shown are the current defaults for this client based on the KYC tier.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">KYC tier</span>
          <Badge variant="outline">{tierLabel}</Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Mint limits</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Single mint</span>
                <span className="font-medium">{formatLimit(limits?.singleMint)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Daily mint</span>
                <span className="font-medium">{formatLimit(limits?.dailyMint)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Monthly mint</span>
                <span className="font-medium">{formatLimit(limits?.monthlyMint)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Redemption limits</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Single redemption</span>
                <span className="font-medium">{formatLimit(limits?.singleRedemption)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Daily redemption</span>
                <span className="font-medium">{formatLimit(limits?.dailyRedemption)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Monthly redemption</span>
                <span className="font-medium">{formatLimit(limits?.monthlyRedemption)}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="text-xs text-muted-foreground">
          To change defaults, update the tier limits configuration for this KYC tier.
        </div>
      </DialogContent>
    </Dialog>
  );
}
