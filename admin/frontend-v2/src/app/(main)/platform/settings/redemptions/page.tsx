import { feeStructuresServerService } from "@/services/fee-structures.server";
import { FeeStructuresPageClient } from "./_components/fee-structures-page-client";

export default async function Page() {
  const initialData = await feeStructuresServerService.getAll();
  const initialDataUpdatedAt = Date.now();

  return <FeeStructuresPageClient initialData={initialData} initialDataUpdatedAt={initialDataUpdatedAt} />;
}
