"use client";

import React, { useState } from "react";

import { AlertTriangle } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDisableMFA } from "@/hooks/use-auth";

interface DisableMfaDialogProps {
  onMfaDisabled: () => void;
}

export function DisableMfaDialog({ onMfaDisabled }: DisableMfaDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mfaToken, setMfaToken] = useState("");
  const [isAutoSubmitting, setIsAutoSubmitting] = useState(false);

  const disableMFAMutation = useDisableMFA();

  // SIMPLIFIED: Remove useCallback and handle the logic directly in the change handler
  const handleTokenChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newToken = e.target.value.trim();
    setMfaToken(newToken);

    // If the new token length exactly matches 6, fire the disable function.
    if (newToken.length === 6) {
      handleAutoDisableMFA(newToken);
    }
  };

  // Separate function for auto-disabling
  const handleAutoDisableMFA = async (token: string) => {
    if (isAutoSubmitting || disableMFAMutation.isPending) return;

    setIsAutoSubmitting(true);
    try {
      await disableMFAMutation.mutateAsync(token);
      onMfaDisabled();
      setIsOpen(false);
      toast(
        <>
          <strong>MFA Disabled 🔓</strong>
          <div>
            Multi-Factor Authentication has been removed from your account.
          </div>
        </>
      );
    } catch (error) {
      toast(
        <>
          <strong>Verification Failed</strong>
          <div>
            {(error as Error).message || "Invalid code. MFA remains enabled."}
          </div>
        </>
      );
      setMfaToken("");
    } finally {
      setIsAutoSubmitting(false);
    }
  };

  // Separate function for manual button click
  const handleManualDisable = async () => {
    if (!mfaToken || mfaToken.length !== 6) return;
    if (isAutoSubmitting || disableMFAMutation.isPending) return;

    try {
      await disableMFAMutation.mutateAsync(mfaToken);
      onMfaDisabled();
      setIsOpen(false);
      toast(
        <>
          <strong>MFA Disabled 🔓</strong>
          <div>
            Multi-Factor Authentication has been removed from your account.
          </div>
        </>
      );
    } catch (error) {
      toast(
        <>
          <strong>Verification Failed</strong>
          <div>
            {(error as Error).message || "Invalid code. MFA remains enabled."}
          </div>
        </>
      );
      setMfaToken("");
    }
  };

  const isMutationLoading = isAutoSubmitting || disableMFAMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" className="ml-4">
          Disable MFA
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Disable Multi-Factor Authentication</DialogTitle>
          <DialogDescription>
            You must verify your identity with a current MFA code to disable
            this security layer.
          </DialogDescription>
        </DialogHeader>

        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Warning</AlertTitle>
          <AlertDescription>
            Disabling MFA will **lower the security** of your account. Proceed
            only if necessary.
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="mfa-code">6-Digit Code</Label>
            <Input
              id="mfa-code"
              placeholder="e.g., 654321"
              value={mfaToken}
              onChange={handleTokenChange}
              maxLength={6}
              inputMode="numeric"
              disabled={isMutationLoading}
              autoFocus
            />
            {mfaToken.length === 6 && isAutoSubmitting && (
              <p className="text-xs text-muted-foreground">Auto-verifying...</p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => setIsOpen(false)}
            disabled={isMutationLoading}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleManualDisable}
            disabled={isMutationLoading || mfaToken.length !== 6}
          >
            {isMutationLoading ? "Disabling..." : "Confirm & Disable"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
