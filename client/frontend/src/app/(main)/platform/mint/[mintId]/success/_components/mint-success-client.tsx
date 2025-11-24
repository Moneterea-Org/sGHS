"use client";

import Link from "next/link";
import { CheckCircle, Copy, ArrowRight, History, Coins, ExternalLink } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

interface MintSuccessClientProps {
  mintId: string;
}

export function MintSuccessClient({ mintId }: MintSuccessClientProps) {
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  return (
    <Card className="w-full border-none shadow-lg">
      <CardHeader className="text-center pb-2">
        <div className="flex justify-center mb-4">
          <div className="rounded-full bg-green-100 p-3 dark:bg-green-900/20">
            <CheckCircle className="w-12 h-12 text-green-600 dark:text-green-500" />
          </div>
        </div>
        <CardTitle className="text-2xl font-bold text-green-600 dark:text-green-500">
          Mint Successful!
        </CardTitle>
        <CardDescription className="text-base mt-2">
          Your sGHS tokens have been successfully minted and sent to your wallet.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="bg-muted/50 p-4 rounded-lg border space-y-1 text-center">
          <p className="text-sm text-muted-foreground">Transaction ID</p>
          <div className="flex items-center justify-center gap-2">
            <code className="font-mono font-semibold text-lg">{mintId}</code>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => copyToClipboard(mintId)}
            >
              <Copy className="h-3 w-3" />
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-medium text-muted-foreground text-center">
            What would you like to do next?
          </h4>
          
          <Button className="w-full" variant="outline" asChild>
            <Link href="/platform/mint">
              <Coins className="mr-2 h-4 w-4" />
              Mint More sGHS Tokens
            </Link>
          </Button>

          <Button className="w-full" variant="outline" asChild>
            <Link href="/platform/stats/transaction-history">
              <History className="mr-2 h-4 w-4" />
              View Transaction History
            </Link>
          </Button>
        </div>
      </CardContent>
      <CardFooter className="justify-center pb-6">
        <Button variant="link" asChild className="text-muted-foreground">
          <Link href="/platform/dashboard">
            Return to Dashboard <ArrowRight className="ml-1 h-3 w-3" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

