import { getCurrentUserServer } from "@/lib/api/auth.server";
import { redirect } from "next/navigation";
import { AccountInfoClient } from "./_components/account-info-client";
import { cookies } from "next/headers";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40003/api";

export default async function AccountInfoPage() {
  // First check if user is authenticated
  const authUser = await getCurrentUserServer();

  if (!authUser) {
    redirect("/auth/login");
  }

  // Fetch full user account details
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

    const response = await fetch(`${API_BASE_URL}/users/account`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Failed to fetch user account");
    }

    const user = await response.json();
    return <AccountInfoClient initialUser={user} />;
  } catch (error) {
    console.error("Error fetching user account:", error);
    redirect("/auth/login");
  }
}
