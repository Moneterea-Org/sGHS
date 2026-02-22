import { redirect } from "next/navigation";
import { getKycDetailsServer } from "@/lib/api/kyc.server";
import { getCurrentUserServer } from "@/lib/api/auth.server";
import { KYCVerificationClient } from "./_components/kyc-verification-client";

export default async function KYCVerificationPage() {
  const user = await getCurrentUserServer();
  
  if (!user) {
    redirect("/auth/login");
  }

  const kycStatus = user.kycStatus?.toUpperCase();

  // Redirect VERIFIED/APPROVED users to dashboard
  if (kycStatus === "VERIFIED" || kycStatus === "APPROVED") {
    redirect("/platform/dashboard");
  }

  // Redirect to form page if KYC not started
  if (!kycStatus || kycStatus === "PENDING" || kycStatus === "NOT_SUBMITTED") {
    redirect("/platform/kyc");
  }

  const [kycDetails] = await Promise.all([
    getKycDetailsServer(),
  ]);

  if (!kycDetails) {
    redirect("/platform/kyc");
  }

  const initialDataUpdatedAt = Date.now();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <KYCVerificationClient 
        initialKycDetails={kycDetails} 
        initialDataUpdatedAt={initialDataUpdatedAt}
        user={user} 
      />
    </div>
  );
}
