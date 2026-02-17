import { StaffEditPageClient } from "./_components/staff-edit-page-client";

interface PageProps {
  params: Promise<{
    staffId: string;
  }>;
}

export default async function Page({ params }: PageProps) {
  const { staffId } = await params;
  return <StaffEditPageClient staffId={staffId} />;
}
