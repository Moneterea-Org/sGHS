import { tierLimitsServerService } from "@/services/tier-limits.server";
import { TierLevel, TierDetails } from "@/types/tier-limits";
import { TierCard } from "./_components/tier-card";

export default async function TierPage() {
  // Fetch all tier details server-side on page load
  let initialTierDetails: Record<TierLevel, TierDetails | null> = {
    TIER_1: null,
    TIER_2: null,
    TIER_3: null,
  };

  try {
    initialTierDetails = await tierLimitsServerService.getAllTierDetails();
  } catch (error) {
    console.error("Failed to fetch tier details server-side:", error);
    // If server-side fetch fails, initialTierDetails will have null values
    // Client-side React Query will handle retry
  }

  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-7xl mx-auto px-4">
        <div className="space-y-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight">KYC Tier Management</h1>
          <p className="text-muted-foreground">
            Manage transaction limits and requirements for each KYC tier level.
          </p>
        </div>

        <div className="space-y-12">
          <TierCard tier="TIER_1" initialTierDetails={initialTierDetails.TIER_1} />
          <TierCard tier="TIER_2" initialTierDetails={initialTierDetails.TIER_2} />
          <TierCard tier="TIER_3" initialTierDetails={initialTierDetails.TIER_3} />
        </div>
      </div>
    </div>
  );
}

