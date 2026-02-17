import { PageHeader } from "@/components/page-header";

export default async function StudentProfilePage() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Student Profile"
        description="View and manage your student profile information"
        backHref="/platform/dashboard"
        backLabel="Back to Dashboard"
      />
      
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4">
        <div className="space-y-6">
          {/* Add your profile content here */}
          <p className="text-muted-foreground">
            Student profile content will go here.
          </p>
        </div>
      </div>
    </div>
  );
}

