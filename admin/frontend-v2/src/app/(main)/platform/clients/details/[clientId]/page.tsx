import { ClientDetailsPageClient } from "./_components/client-details-page-client";

interface PageProps {
  params: Promise<{ clientId: string }>;
}

export default async function Page({ params }: PageProps) {
  const { clientId } = await params;
  return <ClientDetailsPageClient clientId={clientId} />;
}
