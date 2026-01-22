"use client";

import Link from "next/link";
import { ArrowDown, RefreshCw, ArrowLeftRight, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function QuickActions() {
  return (
    <div className="hidden lg:block space-y-4">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        QUICK ACTIONS
      </p>
      <div className="flex flex-wrap gap-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              <ArrowDown className="size-4" />
              Add Funds
              <ChevronDown className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem asChild>
              <Link href="/platform/deposit/mobile-money">Mobile Money</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/platform/deposit/bank">Bank Account</Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button asChild variant="outline" className="gap-2">
          <a href="/platform/redeem">
            <RefreshCw className="size-4" />
            Redeem
          </a>
        </Button>
        <Button
          asChild
          variant="outline"
          className="gap-2"
        >
          <a href="/platform/account/fiat-accounts">
            <ArrowLeftRight className="size-4" />
            Add Fiat Account
          </a>
        </Button>
      </div>
    </div>
  );
}
