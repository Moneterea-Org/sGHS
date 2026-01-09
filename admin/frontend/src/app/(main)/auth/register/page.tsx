"use client";

import { useState, useEffect } from "react";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Command, CheckCircle2, XCircle, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useVerifyStaffToken } from "@/hooks/use-auth";
import { getContentByPath } from "@/lib/content";

import { RegisterForm } from "../_components/register-form";

export default function RegisterV1() {
  const searchParams = useSearchParams();
  const [token, setToken] = useState<string>("");
  const [showDialog, setShowDialog] = useState(true);
  const [mounted, setMounted] = useState(false);

  // Fix hydration error by reading search params only on client
  useEffect(() => {
    setMounted(true);
    const tokenParam = searchParams.get("token") ?? "";
    setToken(tokenParam);
  }, [searchParams]);

  const {
    data: verificationData,
    isLoading,
    isError,
    error,
  } = useVerifyStaffToken(token, { enabled: mounted && !!token });

  const invalidLinkTitle = getContentByPath("auth.register.invalidLink");
  const invalidLinkDescription = getContentByPath("auth.register.invalidLinkDescription");
  const goToLoginText = getContentByPath("auth.register.goToLogin");

  // Prevent hydration mismatch by not rendering until mounted
  // Return a simple loading state that matches the expected structure
  if (!mounted) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!token) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <div className="text-center space-y-4">
          <XCircle className="mx-auto h-12 w-12 text-destructive" />
          <h2 className="text-2xl font-semibold">{invalidLinkTitle}</h2>
          <p className="text-muted-foreground">
            {invalidLinkDescription}
          </p>
          <Button asChild>
            <Link href="/login">{goToLoginText}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Dialog open={showDialog && (isLoading || !!verificationData || isError)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {isLoading && (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  {getContentByPath("auth.mfa.verifyingToken")}
                </>
              )}
              {verificationData && (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  {getContentByPath("auth.mfa.authenticationValid")}
                </>
              )}
              {isError && (
                <>
                  <XCircle className="h-5 w-5 text-destructive" />
                  {getContentByPath("auth.register.verificationFailed")}
                </>
              )}
            </DialogTitle>
            <DialogDescription className="space-y-3">
              {isLoading && (
                <span className="block">
                  {getContentByPath("auth.mfa.verifyingTokenDescription")}
                </span>
              )}
              {verificationData && (
                <div className="space-y-2">
                  <span className="block text-green-600 font-medium">
                    {verificationData.message}
                  </span>
                  <div className="bg-muted rounded-lg p-3 space-y-1 text-sm">
                    <div>
                      <span className="font-medium">Email:</span>{" "}
                      {verificationData.email}
                    </div>
                    <div>
                      <span className="font-medium">Role:</span>{" "}
                      {verificationData.roleName}
                    </div>
                  </div>
                  <span className="block text-muted-foreground text-xs pt-2">
                    {getContentByPath("auth.mfa.clickContinue")}
                  </span>
                </div>
              )}
              {isError && (
                <span className="block text-destructive">
                  {error instanceof Error
                    ? error.message
                    : "Invalid or expired registration link"}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            {isError && (
              <Button asChild variant="outline">
                <Link href="/auth/login">{goToLoginText}</Link>
              </Button>
            )}
            {verificationData && (
              <Button onClick={() => setShowDialog(false)}>
                {getContentByPath("ui.button.continue")}
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <div className="flex h-dvh">
        <div className="bg-background flex w-full items-center justify-center p-8 lg:w-2/3">
          <div className="w-full max-w-md space-y-10 py-24 lg:py-32">
            <div className="space-y-4 text-center">
              <div className="font-medium tracking-tight">
                {getContentByPath("pages.register.heading")}
              </div>
              <div className="text-muted-foreground mx-auto max-w-xl">
                {getContentByPath("pages.register.description")}
              </div>
            </div>
            {verificationData && (
              <div className="space-y-4">
                <RegisterForm
                  defaultValues={{
                    token,
                    email: verificationData.email,
                    role: verificationData.roleName,
                    roleId: verificationData.roleId,
                  }}
                />
                <p className="text-muted-foreground text-center text-xs">
                  {getContentByPath("pages.register.alreadyHaveAccount")}{" "}
                  <Link href="/login" className="text-primary">
                    {getContentByPath("pages.register.loginLink")}
                  </Link>
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-primary hidden lg:block lg:w-1/3">
          <div className="flex h-full flex-col items-center justify-center p-12 text-center">
            <div className="space-y-6">
              <Command className="text-primary-foreground mx-auto size-12" />
              <div className="space-y-2">
                <h1 className="text-primary-foreground text-5xl font-light">
                  {getContentByPath("pages.register.title")}
                </h1>
                <p className="text-primary-foreground/80 text-xl">
                  {getContentByPath("pages.register.subtitle")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
