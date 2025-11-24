"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, AlertCircle, Shield, Sparkles } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface VerificationStepProps {
  status: "checking" | "success" | "failed";
  onVerificationComplete: () => void;
}

export function VerificationStep({ status, onVerificationComplete }: VerificationStepProps) {
  const [progress, setProgress] = useState(0);
  const [currentCheck, setCurrentCheck] = useState(0);

  const verificationChecks = [
    { label: "Account Status", icon: Shield },
    { label: "KYC Verification", icon: CheckCircle2 },
    { label: "Balance Confirmation", icon: Sparkles },
  ];

  useEffect(() => {
    if (status === "checking") {
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          return prev + 2;
        });
      }, 50);

      const checkInterval = setInterval(() => {
        setCurrentCheck((prev) => {
          if (prev >= verificationChecks.length - 1) {
            clearInterval(checkInterval);
            return prev;
          }
          return prev + 1;
        });
      }, 700);

      return () => {
        clearInterval(interval);
        clearInterval(checkInterval);
      };
    } else if (status === "success") {
      setProgress(100);
      setCurrentCheck(verificationChecks.length - 1);
      const timer = setTimeout(() => {
        onVerificationComplete();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [status, onVerificationComplete]);

  return (
    <Card className="border-none shadow-lg">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          {status === "checking" ? (
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          ) : status === "success" ? (
            <CheckCircle2 className="h-8 w-8 text-primary" />
          ) : (
            <AlertCircle className="h-8 w-8 text-destructive" />
          )}
        </div>
        <CardTitle className="text-2xl">
          {status === "checking"
            ? "Verifying Account Status"
            : status === "success"
            ? "Verification Complete"
            : "Verification Failed"}
        </CardTitle>
        <CardDescription>
          {status === "checking"
            ? "Please wait while we verify your account eligibility"
            : status === "success"
            ? "Your account has been verified successfully"
            : "We encountered an issue verifying your account"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-primary transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-center text-xs text-muted-foreground">
            {status === "checking" ? `${Math.round(progress)}% Complete` : "Complete"}
          </p>
        </div>

        {/* Verification Checks */}
        <div className="space-y-3">
          {verificationChecks.map((check, index) => {
            const Icon = check.icon;
            const isCompleted = index <= currentCheck;
            const isCurrent = index === currentCheck && status === "checking";

            return (
              <div
                key={check.label}
                className={`flex items-center gap-3 rounded-lg border p-3 transition-all ${
                  isCompleted
                    ? "border-primary/20 bg-primary/5"
                    : "border-border bg-muted/30"
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all ${
                    isCompleted
                      ? "bg-primary/20 text-primary"
                      : isCurrent
                      ? "bg-primary/20 text-primary animate-pulse"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : isCurrent ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Icon className="h-5 w-5" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{check.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {isCompleted
                      ? "Verified"
                      : isCurrent
                      ? "Checking..."
                      : "Pending"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {status === "failed" && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Please ensure your account is verified and has sufficient balance. 
              Contact support if this issue persists.
            </AlertDescription>
          </Alert>
        )}

        {status === "success" && (
          <div className="flex items-center justify-center gap-2 text-sm text-primary">
            <CheckCircle2 className="h-4 w-4" />
            <span>All checks passed. Proceeding to blockchain selection...</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

