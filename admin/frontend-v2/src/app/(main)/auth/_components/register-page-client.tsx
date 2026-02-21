"use client";

import Link from "next/link";

import { CheckCircle2, Command, Loader2, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useVerifyStaffToken } from "@/hooks/use-verify-staff-token";

import { RegisterForm } from "./register-form";

export function RegisterPageClient({ token }: { token: string }) {
  const hasToken = token.length > 0;
  const { data, isLoading, isError, error } = useVerifyStaffToken(token, {
    enabled: hasToken,
  });

  if (!hasToken) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <div className="text-center space-y-4">
          <XCircle className="mx-auto h-12 w-12 text-destructive" />
          <h2 className="text-2xl font-semibold">Invalid invitation link</h2>
          <p className="text-muted-foreground">
            This registration link is missing a token. Please request a new invitation.
          </p>
          <Button asChild>
            <Link href="/auth/login">Go to login</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <div className="text-center space-y-4">
          <XCircle className="mx-auto h-12 w-12 text-destructive" />
          <h2 className="text-2xl font-semibold">Invitation expired</h2>
          <p className="text-muted-foreground">
            {error instanceof Error
              ? error.message
              : "This invitation link is invalid or has already been used."}
          </p>
          <Button asChild>
            <Link href="/auth/login">Go to login</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh">
      <div className="flex w-full items-center justify-center bg-background p-8 lg:w-2/3">
        <div className="w-full max-w-md space-y-10 py-24 lg:py-32">
          <div className="space-y-4 text-center">
            <div className="flex items-center justify-center gap-2 text-sm text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
              Invitation verified
            </div>
            <div className="font-medium tracking-tight">Complete registration</div>
            <div className="mx-auto max-w-xl text-muted-foreground">
              You&apos;re joining as <span className="font-medium text-foreground">{data.roleName}</span>. Set your
              profile details to finish onboarding.
            </div>
          </div>
          <div className="space-y-4">
            <RegisterForm
              defaultValues={{
                token: data.token,
                email: data.email,
                roleName: data.roleName,
                roleId: data.roleId,
              }}
            />
            <p className="text-center text-muted-foreground text-xs">
              Already have an account?{" "}
              <Link prefetch={false} href="login" className="text-primary">
                Login
              </Link>
            </p>
          </div>
        </div>
      </div>

      <div className="hidden bg-primary lg:block lg:w-1/3">
        <div className="flex h-full flex-col items-center justify-center p-12 text-center">
          <div className="space-y-6">
            <Command className="mx-auto size-12 text-primary-foreground" />
            <div className="space-y-2">
              <h1 className="font-light text-5xl text-primary-foreground">Welcome!</h1>
              <p className="text-primary-foreground/80 text-xl">You&apos;re in the right place.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
