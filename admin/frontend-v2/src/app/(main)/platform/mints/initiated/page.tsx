import { getMintsInitiatedServer } from "@/lib/api/mints.server";
import { InitiatedMintsPageClient } from "./_components/initiated-mints-page-client";

export default async function InitiatedMintsPage() {
  const initialData = await getMintsInitiatedServer();
  return (
    <InitiatedMintsPageClient
      initialData={initialData}
      initialDataUpdatedAt={Date.now()}
    />
  );
}
