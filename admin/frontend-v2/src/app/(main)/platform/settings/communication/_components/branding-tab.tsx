"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";
import { useEmailSettings, useUpdateEmailSettings } from "@/hooks/use-email-settings";
import { toast } from "sonner";
import { ErrorHandler } from "@/lib/errors/handler";

export function BrandingTab() {
  const { data: settings, isLoading, error } = useEmailSettings();
  const updateSettings = useUpdateEmailSettings();
  
  const [frontendUrl, setFrontendUrl] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyLogo, setCompanyLogo] = useState("");
  const [primaryColor, setPrimaryColor] = useState("");
  const [secondaryColor, setSecondaryColor] = useState("");
  const [emailSignature, setEmailSignature] = useState("");

  useEffect(() => {
    if (settings) {
      setFrontendUrl(settings.branding.frontendUrl || "");
      setCompanyName(settings.branding.companyName || "");
      setCompanyLogo(settings.branding.companyLogo || "");
      setPrimaryColor(settings.branding.primaryColor || "");
      setSecondaryColor(settings.branding.secondaryColor || "");
      setEmailSignature(settings.branding.emailSignature || "");
    }
  }, [settings]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    updateSettings.mutate(
      {
        branding: {
          frontendUrl,
          companyName,
          companyLogo: companyLogo || null,
          primaryColor,
          secondaryColor,
          emailSignature,
        },
      },
      {
        onSuccess: () => {
          toast.success("Branding settings updated successfully");
        },
        onError: (error) => {
          const apiError = ErrorHandler.parseApiError(error);
          toast.error("Failed to update branding settings", {
            description: ErrorHandler.getUserMessage(apiError),
          });
        },
      },
    );
  };

  const isSubmitting = updateSettings.isPending;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Email Templates & Branding</h2>
          <p className="text-muted-foreground text-sm">Customize email templates, branding, and visual appearance.</p>
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </CardHeader>
          <CardContent className="space-y-6">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </CardContent>
          <CardFooter>
            <Skeleton className="h-10 w-32" />
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Email Templates & Branding</h2>
          <p className="text-muted-foreground text-sm">Customize email templates, branding, and visual appearance.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Unable to load branding settings. Please try again.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Email Templates & Branding</h2>
        <p className="text-muted-foreground text-sm">Customize email templates, branding, and visual appearance.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Email Branding</CardTitle>
            <CardDescription>Manage email branding elements including logos, colors, and sender details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col gap-6 sm:flex-row">
              <div className="space-y-2 flex-1">
                <Label htmlFor="frontend-url">Base URL for links in email templates</Label>
                <Input
                  id="frontend-url"
                  type="url"
                  value={frontendUrl}
                  onChange={(e) => setFrontendUrl(e.target.value)}
                  placeholder="http://localhost:40001"
                  disabled={isSubmitting}
                  className="w-full"
                />
              </div>

              <div className="space-y-2 flex-1">
                <Label htmlFor="company-name">Company name displayed in emails</Label>
                <Input
                  id="company-name"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Stable Ghana Cedis (sGHS)"
                  disabled={isSubmitting}
                  className="w-full"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="company-logo">URL to company logo for email headers (optional)</Label>
              <Input
                id="company-logo"
                type="url"
                value={companyLogo}
                onChange={(e) => setCompanyLogo(e.target.value)}
                placeholder="https://example.com/logo.png"
                disabled={isSubmitting}
                className="w-full"
              />
            </div>

            <div className="flex flex-col gap-6 sm:flex-row">
              <div className="space-y-2 flex-1">
                <Label htmlFor="primary-color">Primary brand color (hex format)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="primary-color"
                    type="text"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    placeholder="#0066CC"
                    disabled={isSubmitting}
                    className="w-full"
                    maxLength={7}
                  />
                  <div
                    className="size-10 rounded border shrink-0"
                    style={{ backgroundColor: primaryColor || "#0066CC" }}
                  />
                </div>
              </div>

              <div className="space-y-2 flex-1">
                <Label htmlFor="secondary-color">Secondary brand color (hex format)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="secondary-color"
                    type="text"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    placeholder="#00A86B"
                    disabled={isSubmitting}
                    className="w-full"
                    maxLength={7}
                  />
                  <div
                    className="size-10 rounded border shrink-0"
                    style={{ backgroundColor: secondaryColor || "#00A86B" }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email-signature">Default signature appended to all emails</Label>
              <Textarea
                id="email-signature"
                value={emailSignature}
                onChange={(e) => setEmailSignature(e.target.value)}
                placeholder="Best regards, The sGHS Team"
                disabled={isSubmitting}
                className="w-full min-h-[100px]"
                rows={4}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Branding"
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
