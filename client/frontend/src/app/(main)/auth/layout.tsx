import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Authentication - sGHS",
  description: "Sign in to your sGHS account or create a new one",
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-screen bg-background">{children}</div>;
}
