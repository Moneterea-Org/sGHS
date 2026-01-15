import { getAuthUser } from "@/middleware/auth-middleware";
import { redirect } from "next/navigation";
import { AccountInfoClient } from "./_components/account-info-client";

export default async function AccountInfoPage() {
  const user = await getAuthUser();

  if (!user) {
    redirect("/auth/login");
  }

  return <AccountInfoClient initialUser={user} />;
}
