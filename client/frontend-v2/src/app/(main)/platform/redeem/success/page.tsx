import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function RedeemSuccessPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader className="flex flex-col items-center justify-center space-y-4 pt-8">
          <CardTitle className="text-2xl">Redemption Initiated Successfully!</CardTitle>
          <CardDescription>
            Your redemption request has been received and is being processed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">What happens next?</h3>
            <ul className="space-y-1.5 text-muted-foreground list-disc list-inside">
              <li>Once tokens burned are confirmed onchain, your GHS will be credited to your selected account</li>
              <li>The transaction will take 1-24 hours to complete</li>
              <li>You'll receive a notification once the redemption is completed</li>
            </ul>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3 pt-6">
          <Button asChild className="w-full">
            <Link href="/platform/dashboard">Go to Dashboard</Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/platform/redeem">Redeem More Tokens</Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

