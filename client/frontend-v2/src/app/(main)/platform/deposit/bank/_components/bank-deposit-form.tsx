"use client";

import { Building2, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export function BankDepositForm() {
  return (
    <div className="flex flex-col items-center gap-6">
      {/* Header Section */}
      <div className="w-full max-w-5xl space-y-2 text-center">
        <h1 className="text-2xl font-bold">Add Funds via Bank Transfer</h1>
        <p className="text-muted-foreground">
          Transfer Ghana Cedis to your sGHS wallet through our secure bank account
        </p>
      </div>

      {/* Main Card */}
      <Card className="w-full max-w-5xl">
        <CardHeader>
          <CardTitle>Bank Deposit</CardTitle>
          <CardDescription>
            Transfer funds to our bank account to deposit GHS
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Left Side - Platform Bank Account */}
            <div className="space-y-4">
              <Label className="text-sm font-medium">Platform Bank Account</Label>
              <div className="rounded-lg border bg-muted/50 p-4">
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Building2 className="size-5 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">Bank Name</p>
                      <p className="text-xs text-muted-foreground">Account Name</p>
                    </div>
                    <Button variant="ghost" size="icon" className="size-8">
                      <Copy className="size-4" />
                    </Button>
                  </div>
                  <Separator />
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Account Number</span>
                      <span className="font-mono font-medium">1234567890</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Branch</span>
                      <span className="font-medium">Main Branch</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Currency</span>
                      <span className="font-medium">GHS</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Deposit Info Card */}
              <div className="rounded-lg border-2 border-primary/20 bg-primary/5 p-4">
                <div className="space-y-3">
                  <p className="text-sm text-foreground">
                    Bank transfer deposits. You can deposit any amount starting from GHS 100,000.00 per transaction.
                  </p>
                  <Separator />
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Processing time:</span>
                      <span className="font-medium text-foreground">1-3 business days</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Fee:</span>
                      <span className="font-medium text-foreground">Free</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Side - Form Fields and Summary */}
            <div className="space-y-4">
              {/* Amount to Deposit */}
              <div className="space-y-2">
                <Label htmlFor="amount" className="text-sm font-medium">
                  Amount to Deposit
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    GHS
                  </span>
                  <Input
                    id="amount"
                    type="number"
                    placeholder="0.00"
                    className="pl-16"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>

              {/* Reference Number */}
              <div className="space-y-2">
                <Label htmlFor="reference" className="text-sm font-medium">
                  Reference Number
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="reference"
                    type="text"
                    placeholder="Enter reference number"
                    className="font-mono"
                  />
                  <Button variant="outline" size="icon">
                    <Copy className="size-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Enter the reference number from your bank transfer
                </p>
              </div>

              <Separator />

              {/* Transaction Summary */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium">Transaction Summary</h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal (GHS)</span>
                    <span className="font-medium">GHS 0.00</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Processing Fee</span>
                    <span className="font-medium">GHS 0.00</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-base font-semibold">
                    <span>Total (GHS)</span>
                    <span>GHS 0.00</span>
                  </div>
                </div>
              </div>

              {/* Initiate Deposit Button */}
              <Button className="w-full" size="lg">
                Initiate Deposit
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

