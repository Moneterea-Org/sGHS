import { RedeemSuccessClient } from "./_components/redeem-success-client";

interface PageProps {
  params: Promise<{
    redeemId: string;
  }>;
}

export default async function RedeemSuccessPage(props: PageProps) {
  const params = await props.params;
  return (
    <div className="min-h-screen px-4 pt-8 pb-10">
      <div className="mx-auto max-w-7xl">
        <RedeemSuccessClient redeemId={params.redeemId} />
      </div>
    </div>
  );
}
