"use client";

import { useEffect } from "react";

import { useRouter, useSearchParams } from "next/navigation";

import { CheckCircle2, Loader2, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useVerifyAccount } from "@/hooks/use-auth";
import { getContentByPath } from "@/lib/content";

export default function VerifyAccount() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  
  const { mutate: verifyAccount, isPending, isSuccess, isError, error } = useVerifyAccount();

  // Automatically verify account when component mounts with a token
  useEffect(() => {
    if (token && !isSuccess && !isPending && !isError) {
      verifyAccount(token);
    }
  }, [token, isSuccess, isPending, isError, verifyAccount]);

  // No token provided
  if (!token) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="bg-destructive/10 rounded-full p-3">
                <XCircle className="h-8 w-8 text-destructive" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold">{getContentByPath("pages.verifyAccount.missingLinkTitle")}</h2>
                <p className="text-muted-foreground">
                  {getContentByPath("pages.verifyAccount.missingLinkDescription")}
                </p>
              </div>
              <Button onClick={() => router.push("/auth/login")} className="w-full">
                {getContentByPath("ui.button.goToLogin")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Loading state
  if (isPending) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <Loader2 className="h-12 w-12 text-primary animate-spin" />
              <div className="space-y-2">
                <h2 className="text-2xl font-bold">{getContentByPath("pages.verifyAccount.verifyingTitle")}</h2>
                <p className="text-muted-foreground">
                  {getContentByPath("pages.verifyAccount.verifyingDescription")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (isError) {
    const errorMessage = error instanceof Error 
      ? error.message 
      : getContentByPath("pages.verifyAccount.failedDescription");
    
    return (
      <div className="flex h-dvh items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="bg-destructive/10 rounded-full p-3">
                <XCircle className="h-8 w-8 text-destructive" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold">{getContentByPath("pages.verifyAccount.failedTitle")}</h2>
                <p className="text-muted-foreground">{errorMessage}</p>
              </div>
              <div className="flex gap-3 w-full">
                <Button 
                  variant="outline" 
                  onClick={() => router.push("/auth/register")} 
                  className="flex-1"
                >
                  {getContentByPath("ui.button.signUpAgain")}
                </Button>
                <Button 
                  onClick={() => router.push("/auth/login")} 
                  className="flex-1"
                >
                  {getContentByPath("ui.button.goToLogin")}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Success state
  if (isSuccess) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center space-y-6">
              <div className="bg-green-500/10 rounded-full p-4">
                <CheckCircle2 className="h-12 w-12 text-green-500" />
              </div>
              <div className="space-y-2">
                <h1 className="text-3xl font-bold">{getContentByPath("pages.verifyAccount.successTitle")}</h1>
                <p className="text-muted-foreground">
                  {getContentByPath("pages.verifyAccount.successDescription")}
                </p>
              </div>
              <div className="w-full space-y-3 pt-4">
                <Button 
                  onClick={() => router.push("/auth/login")} 
                  className="w-full"
                  size="lg"
                >
                  {getContentByPath("ui.button.continueToLogin")}
                </Button>
                <p className="text-sm text-muted-foreground">
                  {getContentByPath("pages.verifyAccount.successSubtext")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Default state (shouldn't reach here)
  return null;
}