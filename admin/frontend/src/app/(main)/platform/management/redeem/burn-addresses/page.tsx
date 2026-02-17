import { burnAddressesServerService } from "@/services/burn-addresses.server";
import { BurnAddressesPageClient } from "./_components/burn-addresses-page-client";

export default async function Page() {
  // Fetch burn addresses data server-side on page load
  let initialData = null;

  try {
    initialData = await burnAddressesServerService.getBurnAddresses();
  } catch (error) {
    console.error("Failed to fetch burn addresses server-side:", error);
    // If server-side fetch fails, initialData will be null
    // Client-side React Query will handle retry
  }

  return <BurnAddressesPageClient initialData={initialData} />;
}