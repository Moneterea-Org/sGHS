import { getMintsPendingServer } from "@/lib/api/mints.server";
import { PendingMintsPageClient } from "./_components/pending-mints-page-client";

export default async function PendingMintsPage() {
  const initialData = await getMintsPendingServer();
  return (
    <PendingMintsPageClient initialData={initialData} initialDataUpdatedAt={Date.now()} />
  );
}
