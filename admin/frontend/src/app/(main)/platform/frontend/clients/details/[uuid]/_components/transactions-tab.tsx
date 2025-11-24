import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface TransactionsTabProps {
  transactionHistory: Array<{
    id: string;
    type: string;
    amount: string;
    description: string;
    timestamp: string;
    status: string;
    fee: string;
  }>;
}

export function TransactionsTab({ transactionHistory }: TransactionsTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Transaction History</CardTitle>
        <CardDescription>
          Recent sGHS transactions for this client
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {transactionHistory.map((transaction) => (
            <div
              key={transaction.id}
              className="flex items-center justify-between p-3 rounded-lg border"
            >
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                  <span className="text-xs">
                    {transaction.type === "deposit"
                      ? "⬇️"
                      : transaction.type === "withdrawal"
                        ? "⬆️"
                        : "↔️"}
                  </span>
                </div>
                <div>
                  <div className="text-sm font-medium">
                    {transaction.description}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(transaction.timestamp).toLocaleString("en-US")}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium">
                  {transaction.type === "deposit"
                    ? "+"
                    : transaction.type === "withdrawal"
                      ? "-"
                      : ""}
                  GH₵{transaction.amount}
                </div>
                <div className="text-xs text-muted-foreground">
                  Fee: GH₵{transaction.fee}
                </div>
              </div>
              <Badge
                className={
                  transaction.status === "completed"
                    ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                    : transaction.status === "pending"
                      ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                      : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                }
              >
                {transaction.status}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
