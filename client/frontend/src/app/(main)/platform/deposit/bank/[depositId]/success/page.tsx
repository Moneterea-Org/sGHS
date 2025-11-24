import { DepositSuccessClient } from "./_components/deposit-success-client";

interface PageProps {
  params: Promise<{
    depositId: string;
  }>;
}

export default async function DepositSuccessPage(props: PageProps) {
  const params = await props.params;
  return (
    <div className="flex min-h-screen items-start justify-center px-4 pt-8 pb-10">
      <div className="w-full max-w-md">
        <DepositSuccessClient depositId={params.depositId} />
      </div>
    </div>
  );
}
