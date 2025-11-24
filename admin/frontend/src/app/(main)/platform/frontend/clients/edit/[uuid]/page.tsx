import { EditForm } from "./_components/edit-form";
import { EditHeader } from "./_components/edit-header";
import data from "./data.json";

interface PageProps {
  params: Promise<{ uuid: string }>;
}

export default async function Page({ params }: PageProps) {
  const { uuid } = await params;
  const { clientDetails } = data;

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      {/* Header */}
      <EditHeader clientDetails={clientDetails} uuid={uuid} />

      {/* Edit Form */}
      <EditForm data={data} uuid={uuid} />
    </div>
  );
}
