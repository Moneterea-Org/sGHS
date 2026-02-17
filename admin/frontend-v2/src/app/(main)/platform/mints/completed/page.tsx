import { getMintsCompletedServer } from "@/lib/api/mints.server";
import { CompletedMintsPageClient } from "./_components/completed-mints-page-client";

export default async function CompletedMintsPage() {
  const initialData = await getMintsCompletedServer();
  return (
    <CompletedMintsPageClient initialData={initialData} initialDataUpdatedAt={Date.now()} />
  );
}
