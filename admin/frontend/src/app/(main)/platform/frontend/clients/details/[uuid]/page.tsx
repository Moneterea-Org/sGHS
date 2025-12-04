import { clientsServerService } from "@/services/clients.server";
import { ClientDetails } from "@/types/client-details";
import { ClientDetailsWrapper } from "./_components/client-details-wrapper";

interface PageProps {
  params: Promise<{ uuid: string }>;
}

export default async function Page({ params }: PageProps) {
  const { uuid } = await params;

  // Fetch client details server-side on page load
  let initialData: ClientDetails | undefined = undefined;

  try {
    initialData = await clientsServerService.getClientDetails(uuid);
  } catch (error) {
    console.error("Failed to fetch client details server-side:", error);
    // If server-side fetch fails, initialData will be undefined
    // Client-side React Query will handle retry
  }

  return <ClientDetailsWrapper uuid={uuid} initialData={initialData} />;
}
