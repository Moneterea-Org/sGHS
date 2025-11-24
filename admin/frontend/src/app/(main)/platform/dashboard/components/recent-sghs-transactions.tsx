"use client";

import { Eye, MoreHorizontal, ArrowUpRight, ArrowDownLeft } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const sghsTransactions = [
  {
    id: "TXN-001",
    user: {
      name: "Kwame Asante",
      email: "kwame.asante@email.com",
      avatar: "/avatars/01.png",
    },
    amount: "₵1,999.00",
    type: "mint",
    status: "completed",
    date: "2 hours ago",
  },
  {
    id: "TXN-002",
    user: {
      name: "Ama Serwaa",
      email: "ama.serwaa@email.com",
      avatar: "/avatars/02.png",
    },
    amount: "₵2,999.00",
    type: "transfer",
    status: "pending",
    date: "5 hours ago",
  },
  {
    id: "TXN-003",
    user: {
      name: "Kofi Mensah",
      email: "kofi.mensah@email.com",
      avatar: "/avatars/03.png",
    },
    amount: "₵39.00",
    type: "burn",
    status: "completed",
    date: "1 day ago",
  },
  {
    id: "TXN-004",
    user: {
      name: "Akosua Boateng",
      email: "akosua.boateng@email.com",
      avatar: "/avatars/04.png",
    },
    amount: "₵299.00",
    type: "transfer",
    status: "failed",
    date: "2 days ago",
  },
  {
    id: "TXN-005",
    user: {
      name: "Yaw Osei",
      email: "yaw.osei@email.com",
      avatar: "/avatars/05.png",
    },
    amount: "₵99.00",
    type: "mint",
    status: "completed",
    date: "3 days ago",
  },
];

export function RecentSGHSTransactions() {
  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "mint":
        return <ArrowUpRight className="h-4 w-4 text-green-600" />;
      case "burn":
        return <ArrowDownLeft className="h-4 w-4 text-red-600" />;
      case "transfer":
        return <ArrowUpRight className="h-4 w-4 text-blue-600" />;
      default:
        return <ArrowUpRight className="h-4 w-4 text-gray-600" />;
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case "mint":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "burn":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "transfer":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  return (
    <Card className="cursor-pointer">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div>
          <CardTitle>Recent sGHS Transactions</CardTitle>
          <CardDescription>Latest platform transactions</CardDescription>
        </div>
        <Button variant="outline" size="sm" className="cursor-pointer">
          <Eye className="h-4 w-4 mr-2" />
          View All
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {sghsTransactions.map((transaction) => (
          <div key={transaction.id}>
            <div className="flex p-3 rounded-lg border gap-2">
              <Avatar className="h-8 w-8">
                <AvatarImage
                  src={transaction.user.avatar}
                  alt={transaction.user.name}
                />
                <AvatarFallback>
                  {transaction.user.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-1 items-center flex-wrap justify-between gap-1">
                <div className="flex items-center space-x-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">
                      {transaction.user.name}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {transaction.user.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="flex items-center gap-2">
                    {getTransactionIcon(transaction.type)}
                    <Badge className={getTransactionColor(transaction.type)}>
                      {transaction.type}
                    </Badge>
                  </div>
                  <Badge
                    variant={
                      transaction.status === "completed"
                        ? "default"
                        : transaction.status === "pending"
                          ? "secondary"
                          : "destructive"
                    }
                    className="cursor-pointer"
                  >
                    {transaction.status}
                  </Badge>
                  <div className="text-right">
                    <p className="text-sm font-medium">{transaction.amount}</p>
                    <p className="text-xs text-muted-foreground">
                      {transaction.date}
                    </p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 cursor-pointer"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem className="cursor-pointer">
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem className="cursor-pointer">
                        Transaction Receipt
                      </DropdownMenuItem>
                      <DropdownMenuItem className="cursor-pointer">
                        Contact User
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
