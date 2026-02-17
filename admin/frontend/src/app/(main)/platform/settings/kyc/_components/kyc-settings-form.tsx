"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  KycSettings,
  UpdateKycSettingsDto,
  KycProvider,
} from "@/types/settings/kyc";
import { useUpdateKycSettings } from "@/hooks/settings/use-kyc-settings";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Save,
  RotateCcw,
  UserCheck,
  Shield,
  Gauge,
  Eye,
  EyeOff,
} from "lucide-react";
import { toast } from "sonner";

// Zod schema for validation
const kycSettingsSchema = z.object({
  provider: z.object({
    provider: z.enum(["mock", "external", "dojah"]),
    apiKey: z.string().min(1, "API key is required"),
    apiUrl: z.string().url("Must be a valid URL").nullable().or(z.literal("")),
    enabled: z.boolean(),
  }),
  verification: z.object({
    documentVerification: z.boolean(),
    livenessCheck: z.boolean(),
    addressVerification: z.boolean(),
    sanctionsScreening: z.boolean(),
  }),
  thresholds: z.object({
    minimumConfidenceScore: z.number().min(0).max(100),
    manualReviewThreshold: z.number().min(0).max(100),
  }),
});

type KycSettingsFormData = z.infer<typeof kycSettingsSchema>;

interface KycSettingsFormProps {
  settings: KycSettings;
}

export function KycSettingsForm({ settings }: KycSettingsFormProps) {
  const updateMutation = useUpdateKycSettings();
  const [hasChanges, setHasChanges] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);

  const form = useForm<KycSettingsFormData>({
    resolver: zodResolver(kycSettingsSchema),
    defaultValues: {
      provider: {
        provider: settings.provider.provider,
        apiKey: settings.provider.apiKey,
        apiUrl: settings.provider.apiUrl || "",
        enabled: settings.provider.enabled,
      },
      verification: {
        documentVerification: settings.verification.documentVerification,
        livenessCheck: settings.verification.livenessCheck,
        addressVerification: settings.verification.addressVerification,
        sanctionsScreening: settings.verification.sanctionsScreening,
      },
      thresholds: {
        minimumConfidenceScore: settings.thresholds.minimumConfidenceScore,
        manualReviewThreshold: settings.thresholds.manualReviewThreshold,
      },
    },
  });

  // Track form changes
  const originalValues = form.formState.defaultValues;

  // Check if form has changes
  React.useEffect(() => {
    const subscription = form.watch(() => {
      const currentValues = form.getValues();
      const changed =
        JSON.stringify(currentValues) !== JSON.stringify(originalValues);
      setHasChanges(changed);
    });
    return () => subscription.unsubscribe();
  }, [form, originalValues]);

  const onSubmit = async (data: KycSettingsFormData) => {
    try {
      const updateData: UpdateKycSettingsDto = {
        provider: {
          ...data.provider,
          apiUrl: data.provider.apiUrl || null,
        },
        verification: data.verification,
        thresholds: data.thresholds,
      };

      await updateMutation.mutateAsync(updateData);
      setHasChanges(false);
      form.reset(data); // Update default values
    } catch (error) {
      console.error("Failed to update KYC/AML settings:", error);
    }
  };

  const handleReset = () => {
    form.reset();
    setHasChanges(false);
    toast.info("Form reset to original values");
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Sticky Save Button Bar */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b pb-4 mb-6">
          <div className="flex items-center justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              disabled={updateMutation.isPending || !hasChanges}
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </Button>
            <Button
              type="submit"
              disabled={updateMutation.isPending || !hasChanges}
              className="min-w-[120px]"
            >
              <Save className="h-4 w-4 mr-2" />
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="provider" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="provider" className="flex items-center gap-2">
              <UserCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Provider</span>
            </TabsTrigger>
            <TabsTrigger value="verification" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">Verification</span>
            </TabsTrigger>
            <TabsTrigger value="thresholds" className="flex items-center gap-2">
              <Gauge className="h-4 w-4" />
              <span className="hidden sm:inline">Thresholds</span>
            </TabsTrigger>
          </TabsList>

          {/* Provider Configuration Tab */}
          <TabsContent value="provider" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>KYC Provider Configuration</CardTitle>
                <CardDescription>
                  Configure the KYC provider settings and API credentials.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="provider.provider"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>KYC Provider</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={updateMutation.isPending}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select provider" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="mock">Mock (Testing)</SelectItem>
                          <SelectItem value="external">External Provider</SelectItem>
                          <SelectItem value="dojah">Dojah</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Select the KYC provider to use for identity verification
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="provider.apiKey"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>API Key</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={showApiKey ? "text" : "password"}
                            placeholder="Enter API key"
                            {...field}
                            disabled={updateMutation.isPending}
                            className="pr-10"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                            onClick={() => setShowApiKey(!showApiKey)}
                            disabled={updateMutation.isPending}
                          >
                            {showApiKey ? (
                              <EyeOff className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <Eye className="h-4 w-4 text-muted-foreground" />
                            )}
                            <span className="sr-only">
                              {showApiKey ? "Hide" : "Show"} API key
                            </span>
                          </Button>
                        </div>
                      </FormControl>
                      <FormDescription>
                        API key for the KYC provider (will be masked when saved)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="provider.apiUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>API URL</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://api.dojah.io"
                          {...field}
                          value={field.value ?? ""}
                          disabled={updateMutation.isPending}
                        />
                      </FormControl>
                      <FormDescription>
                        Base URL for the KYC provider API (optional for mock provider)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="provider.enabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Enable Provider</FormLabel>
                        <FormDescription>
                          Enable or disable the KYC provider integration
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={updateMutation.isPending}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Verification Settings Tab */}
          <TabsContent value="verification" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Verification Settings</CardTitle>
                <CardDescription>
                  Configure which verification checks are enabled for KYC
                  processing.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="verification.documentVerification"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Document Verification
                        </FormLabel>
                        <FormDescription>
                          Verify identity documents (Ghana Card, Passport, etc.)
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={updateMutation.isPending}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="verification.livenessCheck"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Liveness Check</FormLabel>
                        <FormDescription>
                          Verify that the user is a live person using selfie
                          verification
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={updateMutation.isPending}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="verification.addressVerification"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Address Verification
                        </FormLabel>
                        <FormDescription>
                          Verify the user's residential address
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={updateMutation.isPending}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="verification.sanctionsScreening"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Sanctions Screening
                        </FormLabel>
                        <FormDescription>
                          Screen users against sanctions and watchlists (AML
                          compliance)
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={updateMutation.isPending}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Confidence Thresholds Tab */}
          <TabsContent value="thresholds" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Confidence Thresholds</CardTitle>
                <CardDescription>
                  Configure confidence score thresholds for automated approval
                  and manual review.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="thresholds.minimumConfidenceScore"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Minimum Confidence Score</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Minimum confidence score (0-100) required for
                          automatic approval
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="thresholds.manualReviewThreshold"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Manual Review Threshold</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Confidence score (0-100) below which manual review is
                          required
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="rounded-md bg-muted dark:bg-muted/20 border border-muted dark:border-muted/20 p-3">
                  <p className="text-sm text-muted-foreground dark:text-muted-foreground">
                    <strong>How it works:</strong>
                    <br />
                    • Scores ≥ Minimum Confidence Score: Automatic approval
                    <br />
                    • Scores between Manual Review Threshold and Minimum: Manual
                    review required
                    <br />
                    • Scores &lt; Manual Review Threshold: Automatic rejection
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </form>
    </Form>
  );
}

