import { StaffDetails } from "./_components/details";

interface PageProps {
  params: Promise<{ uuid: string }>;
}

export default async function Page({ params }: PageProps) {
  const { uuid } = await params;

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <StaffDetails uuid={uuid} />
    </div>
  );
}
