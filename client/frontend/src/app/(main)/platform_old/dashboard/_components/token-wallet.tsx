"use client";

import { Plus, Wallet, CreditCard, Smartphone, Building2 } from "lucide-react";
import { siPaypal, siBitcoin, siEthereum } from "simple-icons";

import { SimpleIcon } from "@/components/simple-icon";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent } from "@/components/ui/tabs";

function ChipSVG() {
  return (
    <svg
      enableBackground="new 0 0 132 92"
      viewBox="0 0 132 92"
      xmlns="http://www.w3.org/2000/svg"
      className="w-14"
    >
      <title>Chip</title>
      <rect
        x="0.5"
        y="0.5"
        width="131"
        height="91"
        rx="15"
        className="fill-accent stroke-accent"
      />
      <rect
        x="9.5"
        y="9.5"
        width="48"
        height="21"
        rx="10.5"
        className="fill-accent stroke-accent-foreground"
      />
      <rect
        x="9.5"
        y="61.5"
        width="48"
        height="21"
        rx="10.5"
        className="fill-accent stroke-accent-foreground"
      />
      <rect
        x="9.5"
        y="35.5"
        width="48"
        height="21"
        rx="10.5"
        className="fill-accent stroke-accent-foreground"
      />
      <rect
        x="74.5"
        y="9.5"
        width="48"
        height="21"
        rx="10.5"
        className="fill-accent stroke-accent-foreground"
      />
      <rect
        x="74.5"
        y="61.5"
        width="48"
        height="21"
        rx="10.5"
        className="fill-accent stroke-accent-foreground"
      />
      <rect
        x="74.5"
        y="35.5"
        width="48"
        height="21"
        rx="10.5"
        className="fill-accent stroke-accent-foreground"
      />
    </svg>
  );
}

export function TokenWalletBalance() {
  return (
    <Card className="shadow-xs">
      <CardHeader className="items-center">
        <CardTitle>sGHS Token Wallet</CardTitle>
        <CardDescription>
          Your sGHS token wallet, balance, and recent transactions in one view.
        </CardDescription>
        <CardAction>
          <Button size="icon" variant="outline">
            <Plus className="size-4" />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <Tabs className="gap-4" defaultValue="digital">
          {/* <TabsList className="w-full">
            <TabsTrigger value="digital">Digital Wallet</TabsTrigger>
            <TabsTrigger value="card" disabled>
              Physical Card
            </TabsTrigger>
          </TabsList> */}
          <TabsContent value="digital">
            <div className="space-y-4">
              <div className="bg-secondary relative aspect-8/5 w-full max-w-96 overflow-hidden rounded-xl perspective-distant">
                <div className="absolute top-6 left-6">
                  <Wallet className="fill-primary text-primary-foreground size-8" />
                </div>
                <div className="absolute top-1/2 w-full -translate-y-1/2">
                  <div className="flex items-end justify-between px-6">
                    <span className="text-accent font-mono text-lg leading-none font-medium tracking-wide uppercase">
                      Ebenezer Nana Ofosu
                    </span>
                    <ChipSVG />
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Wallet Address</span>
                  <span className="font-medium tabular-nums">
                    0x••••••••5416
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Network</span>
                  <span className="font-medium tabular-nums">Ethereum</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Backing</span>
                  <span className="font-medium">1:1 GHS</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Daily Limit</span>
                  <span className="font-medium tabular-nums">₵50,000.00</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Available Balance
                  </span>
                  <span className="font-medium tabular-nums">₵13,100.06</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Button className="flex-1" variant="outline" size="sm">
                  Redeem
                </Button>
                {/* <Button className="flex-1" variant="outline" size="sm">
                  Receive
                </Button> */}
                {/* <Button className="flex-1" variant="outline" size="sm">
                  Swap
                </Button> */}
              </div>
            </div>
          </TabsContent>
          <TabsContent value="card">
            Physical card details are currently unavailable
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
