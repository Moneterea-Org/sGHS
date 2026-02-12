import { EmergencyControlPageClient } from "./_components/emergency-control-page-client";

export default function EmergencyControlPage() {
  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Emergency Control</h1>
        <p className="text-muted-foreground">
          Smart contract and platform emergency controls: pause token, blacklist addresses, and incident mode.
        </p>
      </div>
      <EmergencyControlPageClient />
    </div>
  );
}
