"use client";

import { ArrowLeft, Building2, Check, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { FiatAccount } from "@/services/fiat-accounts.service";
import { useFiatAccounts } from "./hooks/use-redeem-data";

interface FiatAccountSelectionStepProps {
  selectedFiatAccountId: string | null;
  onFiatAccountSelect: (account: FiatAccount) => void;
  onBack: () => void;
  onContinue?: () => void | Promise<void>;
  isInitializing?: boolean;
}

export function FiatAccountSelectionStep({
  selectedFiatAccountId,
  onFiatAccountSelect,
  onBack,
  onContinue,
  isInitializing = false,
}: FiatAccountSelectionStepProps) {
  const { data: fiatAccounts = [], isLoading, error } = useFiatAccounts();

  if (isLoading) {
    return (
      <Card className="border-none shadow-lg">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-none shadow-lg">
        <CardContent className="py-12">
          <Alert variant="destructive">
            <AlertDescription>
              {error instanceof Error ? error.message : "Failed to load fiat accounts"}
            </AlertDescription>
          </Alert>
          <Button onClick={onBack} className="w-full mt-4" variant="outline">
            Go Back
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-none shadow-lg">
      <CardHeader>
        <div className="flex items-center gap-2 mb-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="h-8 w-8"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <CardTitle className="text-2xl font-semibold flex items-center gap-2">
              <Building2 className="h-6 w-6 text-primary" />
              Select Fiat Account
            </CardTitle>
            <CardDescription className="mt-1">
              Choose where to receive your GHS
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {fiatAccounts.length > 0 ? (
          <>
            <div className="space-y-2">
              {fiatAccounts.map((account) => {
                const isSelected = selectedFiatAccountId === account.id;
                
                return (
                  <button
                    key={account.id}
                    onClick={() => onFiatAccountSelect(account)}
                    className={`group relative w-full rounded-lg border-2 p-4 text-left transition-all hover:border-primary/50 ${
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-accent/50"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
                          <p className="font-medium truncate">{account.accountName}</p>
                          {account.isDefault && (
                            <Badge variant="secondary" className="text-xs shrink-0">
                              Default
                            </Badge>
                          )}
                          <Badge variant="outline" className="text-xs shrink-0">
                            {account.type}
                          </Badge>
                        </div>
                        <p className="text-sm font-medium text-muted-foreground">
                          {account.provider}
                        </p>
                        <p className="text-xs font-mono text-muted-foreground break-all">
                          {account.accountNumber}
                        </p>
                      </div>
                      {isSelected && (
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground shrink-0">
                          <Check className="h-3 w-3" />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Continue Button */}
            {selectedFiatAccountId && (
              <div className="pt-4 border-t">
                <Button
                  onClick={async () => {
                    if (onContinue && !isInitializing) {
                      await onContinue();
                    }
                  }}
                  className="w-full"
                  size="lg"
                  disabled={isInitializing}
                >
                  {isInitializing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Initializing...
                    </>
                  ) : (
                    "Continue to Review"
                  )}
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="py-12 text-center border-2 border-dashed border-border rounded-lg">
            <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground mb-2">No fiat accounts found</p>
            <p className="text-xs text-muted-foreground mb-4">
              Please add a fiat account to receive funds
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.href = "/platform/deposit/fiat-accounts"}
            >
              Add Fiat Account
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

