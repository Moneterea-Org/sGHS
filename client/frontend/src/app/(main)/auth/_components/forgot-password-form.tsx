"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { getContentByPath } from "@/lib/content";

export function ForgotPasswordForm1({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">{getContentByPath("pages.forgotPassword.title")}</CardTitle>
          <CardDescription>
            {getContentByPath("pages.forgotPassword.description")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <div className="grid gap-6">
              {error && (
                <div className="text-sm text-red-600">{error}</div>
              )}
              {success && (
                <div className="text-sm text-green-600">
                  {getContentByPath("pages.forgotPassword.resetLinkSent")}
                </div>
              )}
              <div className="grid gap-6">
                <div className="grid gap-3">
                  <Label htmlFor="email">{getContentByPath("ui.label.email")}</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder={getContentByPath("ui.placeholder.email")}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isLoading || success}
                  />
                </div>
                <Button 
                  type="submit" 
                  className="w-full cursor-pointer"
                  disabled={isLoading || success}
                >
                  {isLoading ? getContentByPath("pages.forgotPassword.sending") : getContentByPath("ui.button.sendResetLink")}
                </Button>
              </div>
              <div className="text-center text-sm">
                {getContentByPath("pages.forgotPassword.rememberPassword")}{" "}
                <a
                  href="/auth/register"
                  className="underline underline-offset-4"
                >
                  {getContentByPath("pages.forgotPassword.backToSignIn")}
                </a>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
