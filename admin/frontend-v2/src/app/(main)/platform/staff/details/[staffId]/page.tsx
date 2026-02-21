import { StaffDetailsPageClient } from "./_components/staff-details-page-client";

interface PageProps {
  params: Promise<{
    staffId: string;
  }>;
}

export default async function Page({ params }: PageProps) {
  const { staffId } = await params;
  return <StaffDetailsPageClient staffId={staffId} />;
}
