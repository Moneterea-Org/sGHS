import { PageHeader } from "@/components/page-header";

export default async function MentorshipPage() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Mentorship"
        description="Manage your mentorship programs and connections"
        backHref="/platform/dashboard"
        backLabel="Back to Dashboard"
      />
      
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4">
        <div className="space-y-6">
          {/* Add your mentorship content here */}
          <p className="text-muted-foreground">
            Mentorship content will go here.
          </p>
        </div>
      </div>
    </div>
  );
}

