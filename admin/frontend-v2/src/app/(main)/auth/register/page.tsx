import { RegisterPageClient } from "../_components/register-page-client";

export default async function RegisterV1({
  searchParams,
}: {
  searchParams?: Promise<{ token?: string }> | { token?: string };
}) {
  const params = await Promise.resolve(searchParams);
  const token = typeof params?.token === "string" ? params.token : "";
  return <RegisterPageClient token={token} />;
}
