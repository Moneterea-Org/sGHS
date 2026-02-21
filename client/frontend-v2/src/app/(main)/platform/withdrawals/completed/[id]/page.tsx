import { notFound } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getCompletedWithdrawalsServer } from "@/lib/api/withdrawals.server";
import { formatCurrency } from "@/lib/utils";
import type { CompletedWithdrawal } from "@/lib/api/withdrawals";

type Props = { params: Promise<{ id: string }> };

export default async function CompletedWithdrawalDetailPage({ params }: Props) {
  const { id } = await params;
  const list = await getCompletedWithdrawalsServer();
  const withdrawal = list.find((w) => w.id === id);

  if (!withdrawal) {
    notFound();
  }

  const amount =
    typeof withdrawal.cryptoAmount === "string"
      ? parseFloat(withdrawal.cryptoAmount)
      : withdrawal.cryptoAmount;

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/platform/withdrawals/completed" aria-label="Back to completed withdrawals">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Withdrawal details</h1>
          <p className="text-muted-foreground text-sm">
            ID: {withdrawal.id} • Completed {format(new Date(withdrawal.completedAt), "MMM d, yyyy")}
          </p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-4 md:gap-6">
        <Card className="w-full max-w-lg border-l-4 border-l-green-500 bg-green-50/50 dark:bg-green-950/20">
          <CardHeader className="space-y-1">
            <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
              <CheckCircle2 className="size-5" />
              <h2 className="text-lg font-semibold">Completed</h2>
            </div>
            <p className="text-muted-foreground text-sm">
              Withdrawal completed on {format(new Date(withdrawal.completedAt), "PPpp")}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-medium tabular-nums">
                {formatCurrency(amount, { currency: "sGHS" })}
              </span>
            </div>
            {withdrawal.fiatAmount != null && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Received</span>
                <span className="font-medium tabular-nums">
                  {formatCurrency(withdrawal.fiatAmount, { currency: "GHS" })}
                </span>
              </div>
            )}
            {withdrawal.fiatAccount && (
              <>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Account name</span>
                  <span>{withdrawal.fiatAccount.accountName}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Provider</span>
                  <span>{withdrawal.fiatAccount.provider} • {withdrawal.fiatAccount.type}</span>
                </div>
              </>
            )}
            {withdrawal.payoutReference && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Payout reference</span>
                <span className="font-mono text-xs">{withdrawal.payoutReference}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Created</span>
              <span>{format(new Date(withdrawal.createdAt), "PPpp")}</span>
            </div>
            {withdrawal.receivedAt && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">sGHS received at</span>
                <span>{format(new Date(withdrawal.receivedAt), "PPpp")}</span>
              </div>
            )}
            {withdrawal.burnedAt && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Burned at</span>
                <span>{format(new Date(withdrawal.burnedAt), "PPpp")}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex w-full max-w-lg justify-end">
          <Button asChild variant="outline">
            <Link href="/platform/withdrawals/completed">Back to completed withdrawals</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
