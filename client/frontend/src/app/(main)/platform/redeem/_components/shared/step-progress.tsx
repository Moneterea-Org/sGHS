"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RedeemStep } from "../../hooks/use-redeem-flow";

interface StepProgressProps {
  currentStep: RedeemStep;
  className?: string;
}

const STEPS: Array<{ id: RedeemStep; label: string }> = [
  { id: "chain", label: "Chain" },
  { id: "amount", label: "Amount" },
  { id: "wallet", label: "Wallet" },
  { id: "fiat-account", label: "Account" },
  { id: "review", label: "Review" },
];

const STEP_ORDER: RedeemStep[] = ["chain", "amount", "wallet", "fiat-account", "review", "confirming"];

export function StepProgress({ currentStep, className }: StepProgressProps) {
  const currentIndex = STEP_ORDER.indexOf(currentStep);

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center justify-between">
        {STEPS.map((step, index) => {
          const stepIndex = STEP_ORDER.indexOf(step.id);
          const isCompleted = stepIndex < currentIndex;
          const isCurrent = stepIndex === currentIndex;
          const isUpcoming = stepIndex > currentIndex;

          return (
            <div key={step.id} className="flex items-center flex-1">
              {/* Step Circle */}
              <div className="flex flex-col items-center flex-1">
                <div
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all",
                    isCompleted &&
                      "bg-primary border-primary text-primary-foreground",
                    isCurrent &&
                      "bg-primary/10 border-primary text-primary",
                    isUpcoming &&
                      "bg-muted border-border text-muted-foreground"
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <span className="text-sm font-semibold">{index + 1}</span>
                  )}
                </div>
                <span
                  className={cn(
                    "mt-2 text-xs font-medium",
                    isCurrent && "text-primary",
                    isCompleted && "text-muted-foreground",
                    isUpcoming && "text-muted-foreground/50"
                  )}
                >
                  {step.label}
                </span>
              </div>

              {/* Connector Line */}
              {index < STEPS.length - 1 && (
                <div
                  className={cn(
                    "h-0.5 flex-1 mx-2 transition-colors",
                    isCompleted ? "bg-primary" : "bg-border"
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

