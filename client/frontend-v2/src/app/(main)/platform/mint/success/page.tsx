import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function MintSuccessPage() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6 items-center justify-center min-h-[60vh]">
      <Card className="w-full max-w-md text-center">
        <CardHeader className="flex flex-col items-center justify-center space-y-4 pt-8">
          <CardTitle className="text-2xl">Mint Initiated!</CardTitle>
          <CardDescription>
            Your sGHS mint request has been successfully initiated and is being processed. The tokens will be sent to your wallet once the minting is complete.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">What would you like to do next?</h3>
            <ul className="space-y-1.5 text-muted-foreground list-disc list-inside text-left">
              <li>Mint More sGHS Tokens</li>
              <li>View Transaction History</li>
            </ul>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3 pt-6">
          <Button asChild className="w-full">
            <Link href="/platform/dashboard">Go to Dashboard</Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/platform/mint">Mint More Tokens</Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

