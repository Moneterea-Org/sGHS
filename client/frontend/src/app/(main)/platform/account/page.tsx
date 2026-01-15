import { getAuthUser } from "@/middleware/auth-middleware";
import { redirect } from "next/navigation";
import { AccountInfoClient } from "./_components/account-info-client";

export const metadata = {
  title: "Account Info | sGHS",
  description: "View and manage your account information",
};

export default async function AccountSettingsPage() {
  const user = await getAuthUser();

  if (!user) {
    redirect("/auth/login");
  }

  return <AccountInfoClient initialUser={user} />;
}
