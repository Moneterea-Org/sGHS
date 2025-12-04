import { SettingsCards } from "./_components/settings-cards";

export default async function Page() {
  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4">
        <div className="space-y-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight">System Settings</h1>
          <p className="text-muted-foreground">
            Manage system configuration, security policies, and application settings.
          </p>
        </div>
        <SettingsCards />
      </div>
    </div>
  );
} 