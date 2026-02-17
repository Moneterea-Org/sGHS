"use client";

import { TokenPauseCard } from "./token-pause-card";
import { BlacklistCard } from "./blacklist-card";
import { IncidentBannerCard } from "./incident-banner-card";

export function EmergencyControlPageClient() {
  return (
    <div className="flex flex-col gap-6">
      <TokenPauseCard />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BlacklistCard />
        <IncidentBannerCard />
      </div>
    </div>
  );
}
