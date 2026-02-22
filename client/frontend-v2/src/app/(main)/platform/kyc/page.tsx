import { redirect } from "next/navigation";
import { getCurrentUserServer } from "@/lib/api/auth.server";
import { KYCFormClient } from "./_components/kyc-form-client";

export default async function KYCPage() {
  const user = await getCurrentUserServer();
  
  if (!user) {
    redirect("/auth/login");
  }

  return <KYCFormClient initialUser={user} />;
}