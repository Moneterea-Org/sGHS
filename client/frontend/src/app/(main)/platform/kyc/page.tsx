import { redirect } from "next/navigation";
import { getAuthUser } from "@/middleware/auth-middleware";
import { KYCPageClient } from "./_components/kyc-page-client";

export default async function Page() {
  const user = await getAuthUser();

  console.log("kyc page user", user);

  if (!user) {
    redirect("/auth/login");
  }

  // Redirect VERIFIED/APPROVED users to dashboard (they don't need to access KYC form)
  const kycStatus = user.kycStatus?.toUpperCase();
  if (kycStatus === "VERIFIED" || kycStatus === "APPROVED") {
    redirect("/platform/dashboard");
  }

  return <KYCPageClient user={user} />;
}
