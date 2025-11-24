import { EditForm } from "./_components/edit-form";

interface PageProps {
  params: Promise<{ uuid: string }>;
}

export default async function Page({ params }: PageProps) {
  const { uuid } = await params;

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Edit Staff Member
          </h1>
          <p className="text-muted-foreground">
            Update staff member information, permissions, and employment details
          </p>
        </div>
      </div>
      <EditForm uuid={uuid} />
    </div>
  );
}
