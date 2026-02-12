import { getMintsFailedServer } from "@/lib/api/mints.server";
import { FailedMintsPageClient } from "./_components/failed-mints-page-client";

export default async function FailedMintsPage() {
  const initialData = await getMintsFailedServer();
  return <FailedMintsPageClient initialData={initialData} initialDataUpdatedAt={Date.now()} />;
}
