"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useVerifyAccount } from "@/hooks/use-verify-account";

export function VerifyAccountClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  
  const { mutate: verifyAccount, isPending, isSuccess, isError } = useVerifyAccount();

  // Automatically verify account when component mounts with a token
  useEffect(() => {
    if (token && !isSuccess && !isPending && !isError) {
      verifyAccount(token);
    }
  }, [token, isSuccess, isPending, isError, verifyAccount]);

  // No token provided
  if (!token) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader className="flex flex-col items-center justify-center space-y-4 pt-8">
            <div className="bg-destructive/10 rounded-full p-4">
              <XCircle className="h-12 w-12 text-destructive" />
            </div>
            <CardTitle className="text-2xl">Invalid Verification Link</CardTitle>
            <CardDescription>
              No verification token was provided. Please check your email for the verification link.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-col gap-3 pt-6">
            <Button asChild className="w-full">
              <a href="/auth/login">Go to Login</a>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <a href="/auth/register">Register</a>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // Loading state
  if (isPending) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader className="flex flex-col items-center justify-center space-y-4 pt-8">
            <div className="bg-primary/10 rounded-full p-4">
              <Loader2 className="h-12 w-12 text-primary animate-spin" />
            </div>
            <CardTitle className="text-2xl">Verifying Your Account</CardTitle>
            <CardDescription>
              Please wait while we verify your account...
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader className="flex flex-col items-center justify-center space-y-4 pt-8">
            <div className="bg-destructive/10 rounded-full p-4">
              <XCircle className="h-12 w-12 text-destructive" />
            </div>
            <CardTitle className="text-2xl">Verification Failed</CardTitle>
            <CardDescription>
              The verification link is invalid or has expired. Please request a new verification email.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-col gap-3 pt-6">
            <Button asChild className="w-full">
              <a href="/auth/login">Go to Login</a>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <a href="/auth/register">Register Again</a>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // Success state
  if (isSuccess) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader className="flex flex-col items-center justify-center space-y-4 pt-8">
            <div className="bg-green-500/10 rounded-full p-4">
              <CheckCircle2 className="h-12 w-12 text-green-500" />
            </div>
            <CardTitle className="text-2xl">Account Verified!</CardTitle>
            <CardDescription>
              Your email has been verified successfully. You can now log in to your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Redirecting to login page...
            </p>
          </CardContent>
          <CardFooter className="flex flex-col gap-3 pt-6">
            <Button asChild className="w-full">
              <a href="/auth/login">Go to Login</a>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return null;
}

