"use client";

import { useState } from "react";
import Image from "next/image";

import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLogin } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { getContentByPath } from "@/lib/content";

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [isProcessing, setIsProcessing] = useState(false);
  const { mutate: login, isPending } = useLogin();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    // Set processing state to prevent multiple clicks
    setIsProcessing(true);

    login(
      { email, password },
      {
        onSuccess: () => {
          // Keep button disabled during redirect
          // State will reset when component unmounts after redirect
        },
        onError: () => {
          // Re-enable button on error so user can try again
          setIsProcessing(false);
        },
      }
    );
  };

  // Combine isPending and isProcessing to determine if button should be disabled
  const isLoading = isPending || isProcessing;

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0">
        <CardContent className="grid p-0 md:grid-cols-2">
          <form onSubmit={handleSubmit} className="p-6 md:p-8">
            <div className="flex flex-col gap-6">
              <div className="flex flex-col items-center text-center">
                <h1 className="text-2xl font-bold">{getContentByPath("pages.login.title")}</h1>
                <p className="text-muted-foreground text-balance">
                  {getContentByPath("pages.login.description")}
                </p>
              </div>
              <div className="grid gap-3">
                <Label htmlFor="email">{getContentByPath("ui.label.email")}</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder={getContentByPath("ui.placeholder.email")}
                  required
                />
              </div>
              <div className="grid gap-3">
                <div className="flex items-center">
                  <Label htmlFor="password">{getContentByPath("ui.label.password")}</Label>
                  <a
                    href="/auth/forgot-password"
                    className="ml-auto text-sm underline-offset-2 hover:underline"
                  >
                    {getContentByPath("pages.login.forgotPassword")}
                  </a>
                </div>
                <Input 
                  id="password" 
                  name="password" 
                  type="password" 
                  placeholder={getContentByPath("ui.placeholder.password")}
                  required 
                />
              </div>
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    {getContentByPath("pages.login.loggingIn")}
                  </>
                ) : (
                  getContentByPath("ui.button.login")
                )}
              </Button>
              <div className="text-center text-sm">
                {getContentByPath("pages.login.dontHaveAccount")}{" "}
                <a
                  href="/auth/register"
                  className="underline underline-offset-4"
                >
                  {getContentByPath("ui.button.signUp")}
                </a>
              </div>
            </div>
          </form>
          <div className="bg-muted relative hidden md:block">
            <Image
              src="https://ui.shadcn.com/placeholder.svg"
              alt="Image"
              fill
              className="object-cover dark:brightness-[0.95] dark:invert"
            />
          </div>
        </CardContent>
      </Card>
      <div className="text-muted-foreground *:[a]:hover:text-primary text-center text-xs text-balance *:[a]:underline *:[a]:underline-offset-4">
        {getContentByPath("auth.terms.footerText")}{" "}
        <a href="#">{getContentByPath("auth.terms.footerTerms")}</a>{" "}
        and <a href="#">{getContentByPath("auth.terms.footerPrivacy")}</a>.
      </div>
    </div>
  );
}
