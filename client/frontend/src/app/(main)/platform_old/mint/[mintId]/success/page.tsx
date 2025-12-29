import { MintSuccessClient } from "./_components/mint-success-client";

interface PageProps {
  params: Promise<{
    mintId: string;
  }>;
}

export default async function MintSuccessPage(props: PageProps) {
  const params = await props.params;
  return (
    <div className="flex min-h-screen items-start justify-center px-4 pt-8 pb-10">
      <div className="w-full max-w-md">
        <MintSuccessClient mintId={params.mintId} />
      </div>
    </div>
  );
}
