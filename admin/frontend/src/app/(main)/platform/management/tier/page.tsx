import { TierCard } from "./_components/tier-card";

export default function TierPage() {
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
          <TierCard tier="TIER_1" />
          <TierCard tier="TIER_2" />
          <TierCard tier="TIER_3" />
        </div>
      </div>
    </div>
  );
}

