"use client";

import React, { useState } from "react";

import { QrCode, ClipboardCopy, CheckCircle, Eye, EyeOff } from "lucide-react";
import { QRCode } from "react-qrcode-logo";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useConfirmAndEnableMFA, useSetupMFA } from "@/hooks/use-auth";
import { SetupResponse } from "@/types/auth";

interface EnableMfaDialogProps {
  onMfaEnabled: () => void;
}

export function EnableMfaDialog({ onMfaEnabled }: EnableMfaDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [qrData, setQrData] = useState<SetupResponse | null>(null);
  const [mfaToken, setMfaToken] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  const usetupMFA = useSetupMFA();
  const confirmMFAMutation = useConfirmAndEnableMFA();

  const handleInitiateSetup = async () => {
    if (step !== 0) return;
    setIsLoading(true);
    try {
      const data = await usetupMFA.mutateAsync();
      setQrData(data);
      setStep(1);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not initiate MFA setup.";
      toast.error(message, { description: "Setup Failed" });
      setIsOpen(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmMFA = async () => {
    if (!mfaToken || mfaToken.length !== 6) return;
    setIsLoading(true);
    try {
      await confirmMFAMutation.mutateAsync(mfaToken);
      setStep(3);
      onMfaEnabled();
      toast(
        <>
          <div className="font-semibold">MFA Activated! 🛡️</div>
          <div>Multi-Factor Authentication is now enabled on your account.</div>
        </>,
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Invalid MFA code.";
      toast(
        <div>
          <div className="font-semibold text-destructive">
            Verification Failed
          </div>
          <div>{message}</div>
        </div>,
      );
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast(
      <div>
        <div className="font-semibold">{label} Copied</div>
        <div>Please store it safely.</div>
      </div>,
    );
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setStep(0);
      setMfaToken("");
      setQrData(null);
      setShowSecret(false);
    }
    if (open) handleInitiateSetup();
  };

  const formatSecretKey = (secret: string) =>
    secret.replace(/(.{4})/g, "$1 ").trim();

  const renderStep1 = () => (
    <>
      <DialogHeader>
        <DialogTitle>Setup Multi-Factor Authentication</DialogTitle>
        <DialogDescription>
          Scan the QR code with your authenticator app or manually enter the
          secret key.
        </DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="space-y-3">
            <Label>Scan QR Code</Label>
            <div className="p-4 border border-gray-200 rounded-lg bg-white flex justify-center">
              <QRCode
                value={qrData?.qrCode ?? "error"}
                size={200}
                ecLevel="H"
              />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Scan with Google Authenticator, Authy, etc.
            </p>
          </div>

          <div className="space-y-3">
            <Label>Manual Entry Secret Key</Label>
            <div className="relative">
              <Input
                value={qrData?.secret ? formatSecretKey(qrData.secret) : ""}
                readOnly
                type={showSecret ? "text" : "password"}
                className="font-mono text-lg pr-20"
              />
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowSecret(!showSecret)}
                  className="h-8 w-8 p-0"
                >
                  {showSecret ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    copyToClipboard(qrData?.secret ?? "", "Secret Key")
                  }
                  className="h-8 w-8 p-0"
                >
                  <ClipboardCopy className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Use this if you can&apos;t scan the QR code
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-3">
            <Label>Backup Codes</Label>
            <Alert className="bg-amber-50 border-amber-200">
              <AlertDescription className="text-amber-800">
                <strong>Save these backup codes!</strong> They are your only way
                to recover access if you lose your authenticator app.
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-2 gap-2">
              {qrData?.backupCodes.map((code, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-2 border rounded-md"
                >
                  <span className="font-mono text-sm">{code}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      copyToClipboard(code, `Backup Code ${index + 1}`)
                    }
                    className="h-6 w-6 p-0"
                  >
                    <ClipboardCopy className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() =>
                copyToClipboard(
                  qrData?.backupCodes.join("\n") ?? "",
                  "All Backup Codes",
                )
              }
            >
              <ClipboardCopy className="w-4 h-4 mr-2" />
              Copy All Backup Codes
            </Button>
          </div>
        </div>
      </div>

      <DialogFooter className="mt-6">
        <Button onClick={() => setStep(2)} className="min-w-32">
          Next: Verify Code
        </Button>
      </DialogFooter>
    </>
  );

  const renderStep2 = () => (
    <>
      <DialogHeader>
        <DialogTitle>Verify Setup</DialogTitle>
        <DialogDescription>
          Enter the 6-digit code from your authenticator app to complete the
          setup.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-6">
        <div className="space-y-3">
          <Label htmlFor="mfa-code">6-Digit Verification Code</Label>
          <Input
            id="mfa-code"
            placeholder="e.g., 123456"
            value={mfaToken}
            onChange={(e) =>
              setMfaToken(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            maxLength={6}
            inputMode="numeric"
            disabled={isLoading}
            className="text-center text-lg font-mono tracking-widest"
          />
        </div>

        <Alert>
          <AlertDescription>
            Open your authenticator app and enter the 6-digit code shown for
            this account.
          </AlertDescription>
        </Alert>
      </div>

      <DialogFooter className="gap-2">
        <Button
          onClick={handleConfirmMFA}
          disabled={isLoading || mfaToken.length !== 6}
          className="min-w-32"
        >
          {isLoading ? "Verifying..." : "Verify & Activate"}
        </Button>
        <Button
          variant="outline"
          onClick={() => setStep(1)}
          disabled={isLoading}
        >
          Back
        </Button>
      </DialogFooter>
    </>
  );

  const renderStep3 = () => (
    <>
      <DialogHeader className="items-center text-center">
        <CheckCircle className="w-16 h-16 text-green-500 mb-4" />
        <DialogTitle>MFA Successfully Enabled! 🛡️</DialogTitle>
        <DialogDescription className="text-center max-w-md">
          Your account is now protected with multi-factor authentication.
        </DialogDescription>
      </DialogHeader>

      <Alert className="bg-green-50 border-green-200">
        <AlertDescription className="text-green-800">
          <strong>Important:</strong> You will need to enter a verification code
          from your authenticator app every time you log in.
        </AlertDescription>
      </Alert>

      <DialogFooter>
        <Button onClick={() => handleOpenChange(false)} className="min-w-32">
          Close
        </Button>
      </DialogFooter>
    </>
  );

  const renderStep0 = () => (
    <>
      <DialogHeader>
        <DialogTitle>Setting up MFA</DialogTitle>
        <DialogDescription>
          Preparing your multi-factor authentication setup...
        </DialogDescription>
      </DialogHeader>
      <div className="p-8 flex flex-col justify-center items-center space-y-4">
        <QrCode className="w-8 h-8 animate-pulse" />
        <p className="text-muted-foreground">
          Generating QR code and backup codes...
        </p>
      </div>
    </>
  );

  const renderContent = () => {
    switch (step) {
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      case 0:
      default:
        return renderStep0();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" className="ml-4" disabled={isLoading}>
          <QrCode className="w-4 h-4 mr-2" />
          Enable MFA
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        {renderContent()}
      </DialogContent>
    </Dialog>
  );
}
