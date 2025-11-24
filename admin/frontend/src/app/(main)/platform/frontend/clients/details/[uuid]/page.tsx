import { ClientDetailsWrapper } from "./_components/client-details-wrapper";

interface PageProps {
  params: Promise<{ uuid: string }>;
}

export default async function Page({ params }: PageProps) {
  const { uuid } = await params;

  return <ClientDetailsWrapper uuid={uuid} />;
}
