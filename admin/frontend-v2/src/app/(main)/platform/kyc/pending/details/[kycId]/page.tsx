import { PendingKycDetailsPageClient } from "./_components/pending-kyc-details-page-client";

interface PageProps {
  params: Promise<{ kycId: string }>;
  searchParams: Promise<{ type?: string }>;
}

export default async function Page({ params, searchParams }: PageProps) {
  const { kycId } = await params;
  const { type } = await searchParams;
  return <PendingKycDetailsPageClient kycId={kycId} type={type} />;
}
