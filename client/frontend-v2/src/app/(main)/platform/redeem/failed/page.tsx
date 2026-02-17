import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function RedeemFailedPage() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6 items-center justify-center min-h-[60vh]">
      <Card className="w-full max-w-md text-center">
        <CardHeader className="flex flex-col items-center justify-center space-y-4 pt-8">
          <div className="rounded-full bg-destructive/10 p-3">
            <AlertTriangle className="size-6 text-destructive" />
          </div>
          <CardTitle className="text-2xl">Redemption Failed</CardTitle>
          <CardDescription>
            We could not complete your redemption request. Please try again.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">What you can do</h3>
            <ul className="space-y-1.5 text-muted-foreground list-disc list-inside">
              <li>Check your network connection and try again</li>
              <li>Verify your wallet and payout account details</li>
              <li>Contact support if the issue persists</li>
            </ul>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3 pt-6">
          <Button asChild className="w-full">
            <Link href="/platform/redeem">Retry Redemption</Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/platform/dashboard">Back to Dashboard</Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
