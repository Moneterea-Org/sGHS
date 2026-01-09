"use client";

import { Building2, Loader2 } from "lucide-react";
import { useSupportedBanks } from "@/hooks/use-payment-accounts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function SupportedBanksList() {
  const { data: banks, isLoading, error } = useSupportedBanks();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Supported Banks
          </CardTitle>
          <CardDescription>
            List of banks available for payment accounts
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Supported Banks
          </CardTitle>
          <CardDescription>
            List of banks available for payment accounts
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            Failed to load supported banks
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!banks || banks.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Supported Banks
          </CardTitle>
          <CardDescription>
            List of banks available for payment accounts
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            No supported banks found. Add banks to get started.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          Supported Banks
          <Badge variant="secondary" className="ml-2">
            {banks.length}
          </Badge>
        </CardTitle>
        <CardDescription>
          List of banks available for payment accounts
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {banks.map((bank, index) => (
            <div
              key={bank.value || index}
              className="flex items-center gap-2 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors"
            >
              <Building2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span className="text-sm font-medium">{bank.name}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

