import { CheckCircle2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function BankDepositSuccessPage() {
  return (
    <div className="@container/main flex flex-col items-center justify-center min-h-[60vh] gap-6">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-4 pb-4">
          <div className="flex justify-center">
            <div className="rounded-full bg-primary/10 p-4">
              <CheckCircle2 className="size-12 text-primary" />
            </div>
          </div>
          <div className="space-y-2">
            <CardTitle className="text-2xl">Deposit Initiated Successfully!</CardTitle>
            <CardDescription className="text-base">
              Your bank transfer deposit has been initiated and is being processed.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg bg-muted/50 p-4 space-y-2 text-sm">
            <p className="text-muted-foreground">
              <strong className="text-foreground">What happens next?</strong>
            </p>
            <ul className="space-y-1.5 text-muted-foreground list-disc list-inside">
              <li>Your deposit will be processed within 12-24 business hours</li>
              <li>You'll receive a notification once the deposit is confirmed</li>
            </ul>
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <Button asChild className="w-full">
              <Link href="/platform/stats/deposits-history">
                View Deposit History
                <ArrowRight className="ml-2 size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/platform/dashboard">Go to Dashboard</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
