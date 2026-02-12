"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { RecentTransaction } from "@/lib/api/dashboard";

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function getStatusBadgeVariant(status: RecentTransaction["status"]) {
  switch (status) {
    case "completed":
      return "default";
    case "failed":
      return "destructive";
    case "pending":
      return "secondary";
    default:
      return "default";
  }
}

function getTypeBadgeVariant(type: RecentTransaction["type"]) {
  switch (type) {
    case "mint":
      return "default";
    case "redeem":
      return "secondary";
    case "deposit":
      return "outline";
    case "withdrawal":
      return "outline";
    default:
      return "default";
  }
}

export function RecentTransactions({
  transactions,
  title = "Recent sGHS Transactions",
  description = "Latest platform transactions",
  titleRowDescription,
  className,
  contentClassName,
  limit = 7,
}: {
  transactions: RecentTransaction[];
  title?: string;
  description?: string;
  /** When set, title and this description render on one row with same height (e.g. for Onchain tab). */
  titleRowDescription?: string;
  className?: string;
  /** Optional class for CardContent (e.g. flex-1 min-h-0 when card is in a stretched grid). */
  contentClassName?: string;
  /** Max number of transactions to show (default 7). */
  limit?: number;
}) {
  const displayTransactions = transactions.slice(0, limit);

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {titleRowDescription != null ? (
            <div className="flex flex-1 items-center gap-4 min-h-10 [&>*]:leading-tight">
              <CardTitle className="text-base !leading-tight">{title}</CardTitle>
              <span className="text-sm text-muted-foreground">{titleRowDescription}</span>
            </div>
          ) : (
            <div>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
          )}
          <Button variant="outline" size="sm" className="shrink-0">
            <Eye className="mr-2 size-4" />
            View All
          </Button>
        </div>
      </CardHeader>
      <CardContent className={contentClassName}>
        <div className="space-y-4">
          {displayTransactions.map((transaction) => (
            <div key={transaction.id} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
              <div className="flex items-center gap-3 flex-1">
                <Avatar className="size-8">
                  <AvatarFallback className="text-xs">{getInitials(transaction.user.name)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">{transaction.user.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{transaction.user.email}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="font-semibold text-sm">{transaction.amount}</div>
                  <div className="text-xs text-muted-foreground">{transaction.date}</div>
                </div>
                <Badge variant={getTypeBadgeVariant(transaction.type)} className="text-xs">
                  {transaction.type}
                </Badge>
                <Badge variant={getStatusBadgeVariant(transaction.status)} className="text-xs">
                  {transaction.status}
                </Badge>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="size-8">
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>View Details</DropdownMenuItem>
                    <DropdownMenuItem>Export</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

