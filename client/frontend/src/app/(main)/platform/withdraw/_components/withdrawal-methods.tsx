"use client";

import {
  Building2,
  Smartphone,
  Banknote,
  CheckCircle,
  Clock,
  AlertCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";

import { type WithdrawalMethodType } from "./schema";

interface WithdrawalMethodsProps {
  methods: WithdrawalMethodType[];
  selectedMethod: string | null;
  onSelectMethod: (method: WithdrawalMethodType) => void;
}

const getMethodIcon = (iconName: string) => {
  switch (iconName) {
    case "Building2":
      return <Building2 className="size-6" />;
    case "Smartphone":
      return <Smartphone className="size-6" />;
    case "Banknote":
      return <Banknote className="size-6" />;
    default:
      return <Building2 className="size-6" />;
  }
};

const getStatusIcon = (isActive: boolean) => {
  if (isActive) {
    return <CheckCircle className="size-4 text-green-500" />;
  }
  return <AlertCircle className="size-4 text-gray-400" />;
};

export function WithdrawalMethods({
  methods,
  selectedMethod,
  onSelectMethod,
}: WithdrawalMethodsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Withdrawal Methods</CardTitle>
        <CardDescription>
          Choose how you want to convert sGHS tokens to Ghana Cedis
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {methods.map((method) => (
          <div
            key={method.id}
            className={`p-4 rounded-lg border cursor-pointer transition-all ${
              selectedMethod === method.id
                ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                : "border-border hover:border-primary/50 hover:bg-muted/50"
            }`}
            onClick={() => onSelectMethod(method)}
          >
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0">{getMethodIcon(method.icon)}</div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="font-medium">{method.name}</h3>
                  {getStatusIcon(method.isActive)}
                  {method.isActive && (
                    <Badge variant="outline" className="text-xs">
                      Available
                    </Badge>
                  )}
                </div>

                <p className="text-sm text-muted-foreground mb-3">
                  {method.description}
                </p>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-muted-foreground">Amount Range:</span>
                    <p className="font-medium">
                      {formatCurrency(method.minAmount, { currency: "GHS" })} -{" "}
                      {formatCurrency(method.maxAmount, { currency: "GHS" })}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Fee:</span>
                    <p className="font-medium">
                      {formatCurrency(method.fee, { currency: "GHS" })}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Processing:</span>
                    <p className="font-medium">{method.processingTime}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">KYC Required:</span>
                    <p className="font-medium">
                      {method.kycRequired ? (
                        <Badge
                          variant="outline"
                          className="text-xs bg-yellow-100 text-yellow-800 border-yellow-200"
                        >
                          Yes
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-xs bg-green-100 text-green-800 border-green-200"
                        >
                          No
                        </Badge>
                      )}
                    </p>
                  </div>
                </div>

                {/* Method-specific details */}
                {method.banks && method.banks.length > 0 && (
                  <div className="mt-3">
                    <span className="text-xs text-muted-foreground">
                      Supported Banks:
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {method.banks.slice(0, 3).map((bank) => (
                        <Badge
                          key={bank.code}
                          variant="secondary"
                          className="text-xs"
                        >
                          {bank.name}
                        </Badge>
                      ))}
                      {method.banks.length > 3 && (
                        <Badge variant="secondary" className="text-xs">
                          +{method.banks.length - 3} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}

                {method.providers && method.providers.length > 0 && (
                  <div className="mt-3">
                    <span className="text-xs text-muted-foreground">
                      Providers:
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {method.providers.map((provider) => (
                        <Badge
                          key={provider.code}
                          variant="secondary"
                          className="text-xs"
                        >
                          {provider.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {method.locations && method.locations.length > 0 && (
                  <div className="mt-3">
                    <span className="text-xs text-muted-foreground">
                      Pickup Locations:
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {method.locations.slice(0, 2).map((location) => (
                        <Badge
                          key={location.name}
                          variant="secondary"
                          className="text-xs"
                        >
                          {location.name}
                        </Badge>
                      ))}
                      {method.locations.length > 2 && (
                        <Badge variant="secondary" className="text-xs">
                          +{method.locations.length - 2} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        <Separator />

        <div className="text-center">
          <p className="text-xs text-muted-foreground">
            All withdrawals are subject to AML/KYC compliance requirements as
            per Bank of Ghana regulations
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
