import { EditRoleDetails } from "./_components/edit-role-details";

interface PageProps {
  params: Promise<{ uuid: string }>;
}

export default async function Page({ params }: PageProps) {
  const { uuid } = await params;

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <EditRoleDetails uuid={uuid} />
    </div>
  );
}
