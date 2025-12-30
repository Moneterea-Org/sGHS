"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Edit, Shield, TrendingUp } from "lucide-react";
import { TierDetails } from "@/types/tier-limits";
import { EditTierLimitsDialog } from "./edit-tier-limits-dialog";
import { useTierDetails } from "@/hooks/use-tier-limits";
import { Loader2 } from "lucide-react";

interface TierCardProps {
  tier: "TIER_1" | "TIER_2" | "TIER_3";
  initialTierDetails?: TierDetails | null;
}

const tierConfig = {
  TIER_1: {
    label: "Tier 1",
    description: "Basic verified users with standard limits",
    color: "bg-outline text-primary border border-primary shadow-sm",
    icon: Shield,
  },
  TIER_2: {
    label: "Tier 2",
    description: "Enhanced verification with higher limits",
    color: "bg-outline text-secondary-foreground border border-secondary shadow-sm",
    icon: TrendingUp,
  },
  TIER_3: {
    label: "Tier 3",
    description: "Premium tier with maximum limits",
    color: "bg-outline text-outline-foreground border border-outline shadow-sm",
    icon: Shield,
  },
};

export function TierCard({ tier, initialTierDetails }: TierCardProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const { data: queryTierDetails, isLoading, error } = useTierDetails(
    tier,
    true,
    initialTierDetails ?? undefined
  );
  const config = tierConfig[tier];
  const Icon = config.icon;

  // Use data from query or fallback to initialTierDetails - ensures data is always available
  const tierDetails = queryTierDetails ?? initialTierDetails;

  // Show loading state only if we don't have initialTierDetails
  if (isLoading && !initialTierDetails) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-muted">
                    <Icon className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div>
                    <CardTitle>{config.label}</CardTitle>
                    <CardDescription>{config.description}</CardDescription>
                  </div>
                </div>
                <Badge className={config.color}>{tier}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error || !tierDetails) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-muted">
                    <Icon className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div>
                    <CardTitle>{config.label}</CardTitle>
                    <CardDescription>{config.description}</CardDescription>
                  </div>
                </div>
                <Badge className={config.color}>{tier}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-destructive">
                Failed to load tier details
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4 mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-primary/10">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">{config.label}</h2>
            <p className="text-sm text-muted-foreground">{config.description}</p>
          </div>
          <Badge className={config.color}>{tier}</Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Mint Limits Card */}
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="text-base">Mint Limits</CardTitle>
              <CardDescription>Token minting restrictions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-xs text-muted-foreground mb-1">Single Mint</div>
                <div className="text-lg font-semibold">
                  GH₵{(tierDetails.singleMint ?? 0).toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">Daily Mint</div>
                <div className="text-lg font-semibold">
                  GH₵{(tierDetails.dailyMint ?? 0).toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">Monthly Mint</div>
                <div className="text-lg font-semibold">
                  GH₵{(tierDetails.monthlyMint ?? 0).toLocaleString()}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Transaction Limits Card */}
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="text-base">Transaction Limits</CardTitle>
              <CardDescription>Transaction restrictions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-xs text-muted-foreground mb-1">Single Transaction</div>
                <div className="text-lg font-semibold">
                  GH₵{(tierDetails.singleTransaction ?? 0).toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">Daily Transaction</div>
                <div className="text-lg font-semibold">
                  GH₵{(tierDetails.dailyTransaction ?? 0).toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">Monthly Transaction</div>
                <div className="text-lg font-semibold">
                  GH₵{(tierDetails.monthlyTransaction ?? 0).toLocaleString()}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Redemption Limits Card */}
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="text-base">Redemption Limits</CardTitle>
              <CardDescription>Token redemption restrictions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-xs text-muted-foreground mb-1">Single Redemption</div>
                <div className="text-lg font-semibold">
                  GH₵{(tierDetails.singleRedemption ?? 0).toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">Daily Redemption</div>
                <div className="text-lg font-semibold">
                  GH₵{(tierDetails.dailyRedemption ?? 0).toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">Monthly Redemption</div>
                <div className="text-lg font-semibold">
                  GH₵{(tierDetails.monthlyRedemption ?? 0).toLocaleString()}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Edit Button */}
        <div className="flex justify-end">
          <Button
            variant="outline"
            onClick={() => setIsEditDialogOpen(true)}
          >
            <Edit className="h-4 w-4 mr-2" />
            Edit {config.label} Limits
          </Button>
        </div>
      </div>

      <EditTierLimitsDialog
        tier={tier}
        tierDetails={tierDetails}
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
      />
    </>
  );
}
