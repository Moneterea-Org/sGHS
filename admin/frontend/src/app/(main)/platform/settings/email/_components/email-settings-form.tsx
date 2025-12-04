"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  EmailSettings,
  UpdateEmailSettingsDto,
  EmailProvider,
  EmailProviderConfig,
  EmailTemplateType,
  EmailTemplate,
} from "@/types/settings/email";
import { useUpdateEmailSettings } from "@/hooks/settings/use-email-settings";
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
import { Textarea } from "@/components/ui/textarea";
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
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Save, RotateCcw, Mail, Palette, Bell, Plus, Trash2, FileText, Eye } from "lucide-react";
import { toast } from "sonner";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  EmailSettings,
  UpdateEmailSettingsDto,
  EmailProvider,
  EmailProviderConfig,
  EmailTemplateType,
  EmailTemplate,
} from "@/types/settings/email";

// Provider display names
const providerNames: Record<EmailProvider, string> = {
  resend: "Resend",
  sendgrid: "SendGrid",
  ses: "AWS SES",
  mailgun: "Mailgun",
  postmark: "Postmark",
};

// Email template display names and descriptions
const emailTemplateInfo: Record<EmailTemplateType, { name: string; description: string }> = {
  email_verification: {
    name: "Email Verification",
    description: "Sent immediately after sign-up to verify the user's email address",
  },
  kyc_approved: {
    name: "KYC Approved",
    description: "Sent when the user's identity documents are verified, unlocking minting/burning capabilities",
  },
  kyc_action_required: {
    name: "KYC Action Required",
    description: "Sent if the KYC documents are rejected or unclear, asking the user to re-upload",
  },
  fiat_deposit_received: {
    name: "Fiat Deposit Received",
    description: "Sent when the bank confirms the user's GHS deposit, notifying them that minting has started",
  },
  mint_success: {
    name: "Mint Success",
    description: "Sent when the smart contract successfully mints sGHS and transfers it to the user's wallet",
  },
  redemption_initiated: {
    name: "Redemption Initiated",
    description: "Sent when the system detects the user has sent sGHS to the burn address",
  },
  fiat_disbursed: {
    name: "Fiat Disbursed",
    description: "Sent when the GHS cash has been wired to the user's bank account",
  },
  password_reset: {
    name: "Password Reset",
    description: "Sent when a user requests a new password",
  },
  new_login_alert: {
    name: "New Login Alert",
    description: "Sent when a login occurs from a new IP or device to prevent unauthorized access",
  },
  monthly_attestation: {
    name: "Monthly Attestation",
    description: "Monthly reserve attestation report sent to users",
  },
  auth_otp_code: {
    name: "OTP / 2FA Code",
    description: "One-Time Password for login verification, high-value transactions, or sensitive settings changes",
  },
  auth_magic_link: {
    name: "Magic Link / Passwordless Login",
    description: "Secure passwordless login link sent to user's email",
  },
  auth_device_verify: {
    name: "New Device Authorization",
    description: "Authorization request when user logs in from a new device or location",
  },
  auth_password_changed: {
    name: "Password Changed Confirmation",
    description: "Security confirmation sent immediately after password change",
  },
};

// Zod schema for validation
const emailProviderConfigSchema = z.object({
  provider: z.enum(["resend", "sendgrid", "ses", "mailgun", "postmark"]),
  apiKey: z.string().min(1, "API key is required"),
  fromEmail: z.string().email("Must be a valid email address"),
  fromName: z.string().min(1, "From name is required"),
  enabled: z.boolean(),
});

const emailSettingsSchema = z.object({
  providers: z.array(emailProviderConfigSchema).min(1, "At least one provider is required"),
  defaultProvider: z.enum(["resend", "sendgrid", "ses", "mailgun", "postmark"]),
  securityEmail: z.string().email("Must be a valid email address"),
  providerAssignment: z.object({
    notifications: z.enum(["resend", "sendgrid", "ses", "mailgun", "postmark"]),
    marketing: z.enum(["resend", "sendgrid", "ses", "mailgun", "postmark"]),
    securityAlerts: z.enum(["resend", "sendgrid", "ses", "mailgun", "postmark"]),
    systemUpdates: z.enum(["resend", "sendgrid", "ses", "mailgun", "postmark"]),
    transactional: z.enum(["resend", "sendgrid", "ses", "mailgun", "postmark"]),
  }),
  templates: z.object({
    frontendUrl: z.string().url("Must be a valid URL"),
    emailSignature: z.string(),
    companyName: z.string().min(1, "Company name is required"),
    companyLogo: z.string().url().nullable().or(z.literal("")),
    primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color"),
    secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color"),
  }),
  preferences: z.object({
    enableNotifications: z.boolean(),
    enableMarketing: z.boolean(),
    enableSecurityAlerts: z.boolean(),
    enableSystemUpdates: z.boolean(),
  }),
});

type EmailSettingsFormData = z.infer<typeof emailSettingsSchema>;

interface EmailSettingsFormProps {
  settings: EmailSettings;
}

export function EmailSettingsForm({ settings }: EmailSettingsFormProps) {
  const updateMutation = useUpdateEmailSettings();
  const [hasChanges, setHasChanges] = useState(false);
  const [localProviders, setLocalProviders] = useState<EmailProviderConfig[]>(
    settings.providers
  );
  const [localEmailTemplates, setLocalEmailTemplates] = useState<Record<string, EmailTemplate>>(
    settings.templates || {}
  );
  const [previewTemplate, setPreviewTemplate] = useState<EmailTemplateType | null>(null);

  const form = useForm<EmailSettingsFormData>({
    resolver: zodResolver(emailSettingsSchema),
    defaultValues: {
      providers: settings.providers,
      defaultProvider: settings.defaultProvider,
      securityEmail: settings.securityEmail,
      providerAssignment: settings.providerAssignment,
      templates: {
        frontendUrl: settings.branding.frontendUrl,
        emailSignature: settings.branding.emailSignature,
        companyName: settings.branding.companyName,
        companyLogo: settings.branding.companyLogo ?? "",
        primaryColor: settings.branding.primaryColor,
        secondaryColor: settings.branding.secondaryColor,
      },
      preferences: {
        enableNotifications: settings.preferences.enableNotifications,
        enableMarketing: settings.preferences.enableMarketing,
        enableSecurityAlerts: settings.preferences.enableSecurityAlerts,
        enableSystemUpdates: settings.preferences.enableSystemUpdates,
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
        JSON.stringify(currentValues) !== JSON.stringify(originalValues) ||
        JSON.stringify(localProviders) !== JSON.stringify(settings.providers) ||
        JSON.stringify(localEmailTemplates) !== JSON.stringify(settings.templates);
      setHasChanges(changed);
    });
    return () => subscription.unsubscribe();
  }, [form, originalValues, localProviders, settings.providers, localEmailTemplates, settings.templates]);

  // Sync localProviders with form
  React.useEffect(() => {
    form.setValue("providers", localProviders);
  }, [localProviders, form]);

  const onSubmit = async (data: EmailSettingsFormData) => {
    try {
      const updateData: UpdateEmailSettingsDto = {
        providers: localProviders,
        defaultProvider: data.defaultProvider,
        securityEmail: data.securityEmail,
        providerAssignment: data.providerAssignment,
        branding: {
          ...data.templates,
          companyLogo: data.templates.companyLogo || null,
        },
        templates: localEmailTemplates,
        preferences: data.preferences,
      };

      await updateMutation.mutateAsync(updateData);
      setHasChanges(false);
      form.reset(data); // Update default values
    } catch (error) {
      console.error("Failed to update email settings:", error);
    }
  };

  const handleReset = () => {
    form.reset();
    setLocalProviders(settings.providers);
    setLocalEmailTemplates(settings.templates || {});
    setHasChanges(false);
    toast.info("Form reset to original values");
  };

  const handleUpdateEmailTemplate = (type: EmailTemplateType, updates: Partial<EmailTemplate>) => {
    setLocalEmailTemplates((prev) => ({
      ...prev,
      [type]: {
        ...prev[type],
        type,
        subject: prev[type]?.subject || "",
        html: prev[type]?.html || "",
        enabled: prev[type]?.enabled ?? true,
        ...updates,
      },
    }));
  };

  const handleAddProvider = (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    const availableProviders: EmailProvider[] = ["resend", "sendgrid", "ses", "mailgun", "postmark"];
    const usedProviders = localProviders.map((p) => p.provider);
    const newProvider = availableProviders.find((p) => !usedProviders.includes(p));

    if (newProvider) {
      const newProviderConfig: EmailProviderConfig = {
        provider: newProvider,
        apiKey: "",
        fromEmail: settings.providers[0]?.fromEmail || "noreply@sghs.so",
        fromName: settings.providers[0]?.fromName || "sGHS",
        enabled: false,
      };
      
      setLocalProviders([...localProviders, newProviderConfig]);
      toast.success(`${providerNames[newProvider]} provider added`);
    } else {
      toast.error("All available providers are already added");
    }
  };

  const handleRemoveProvider = (index: number) => {
    if (localProviders.length <= 1) {
      toast.error("At least one provider is required");
      return;
    }
    const removed = localProviders[index];
    setLocalProviders(localProviders.filter((_, i) => i !== index));

    // Update default provider if it was the removed one
    if (form.getValues("defaultProvider") === removed.provider) {
      form.setValue("defaultProvider", localProviders[0]?.provider || "resend");
    }

    // Update provider assignments if they used the removed provider
    const assignments = form.getValues("providerAssignment");
    const newDefault = localProviders[0]?.provider || "resend";
    Object.keys(assignments).forEach((key) => {
      if (assignments[key as keyof typeof assignments] === removed.provider) {
        form.setValue(`providerAssignment.${key}` as any, newDefault);
      }
    });
  };

  const handleUpdateProvider = (index: number, updates: Partial<EmailProviderConfig>) => {
    const updated = [...localProviders];
    updated[index] = { ...updated[index], ...updates };
    setLocalProviders(updated);
  };

  const enabledProviders = localProviders.filter((p) => p.enabled);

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
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="provider" className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              <span className="hidden sm:inline">Providers</span>
            </TabsTrigger>
            <TabsTrigger value="assignment" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">Assignment</span>
            </TabsTrigger>
            <TabsTrigger value="branding" className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              <span className="hidden sm:inline">Branding</span>
            </TabsTrigger>
            <TabsTrigger value="email-templates" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Email Templates</span>
            </TabsTrigger>
            <TabsTrigger value="preferences" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">Preferences</span>
            </TabsTrigger>
          </TabsList>

          {/* Email Providers Tab */}
          <TabsContent value="provider" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Email Provider Configuration</CardTitle>
                    <CardDescription>
                      Configure multiple email providers and their API keys.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={(e) => handleAddProvider(e)}
                    disabled={updateMutation.isPending}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Provider
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Accordion type="single" collapsible className="w-full">
                  {localProviders.map((provider, index) => (
                    <AccordionItem key={index} value={`provider-${index}`} className="border rounded-lg px-4 mb-2">
                      <div className="flex items-center justify-between w-full">
                        {/* Left side - Provider badges */}
                        <div className="flex items-center gap-3">
                          <Badge variant={provider.enabled ? "default" : "secondary"}>
                            {providerNames[provider.provider]}
                          </Badge>
                          {provider.enabled && (
                            <Badge variant="outline" className="text-xs">
                              Active
                            </Badge>
                          )}
                          {!provider.enabled && (
                            <Badge variant="secondary" className="text-xs">
                              Disabled
                            </Badge>
                          )}
                        </div>
                        {/* Right side - Accordion arrow and delete button */}
                        <div className="flex items-center gap-2">
                          {localProviders.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveProvider(index)}
                              disabled={updateMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          )}
                          <AccordionTrigger className="hover:no-underline [&>svg]:ml-0">
                            <span className="sr-only">Toggle provider details</span>
                          </AccordionTrigger>
                        </div>
                      </div>
                      <AccordionContent>
                        <div className="space-y-4 pt-4">
                          <div className="grid gap-4 md:grid-cols-2">
                            <div>
                              <FormLabel>Provider</FormLabel>
                              <Input
                                value={providerNames[provider.provider]}
                                disabled
                                className="bg-muted"
                              />
                            </div>
                            <div className="flex items-end">
                              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 w-full">
                                <div className="space-y-0.5">
                                  <FormLabel className="text-sm">Enabled</FormLabel>
                                </div>
                                <FormControl>
                                  <Switch
                                    checked={provider.enabled}
                                    onCheckedChange={(checked) =>
                                      handleUpdateProvider(index, { enabled: checked })
                                    }
                                    disabled={updateMutation.isPending}
                                  />
                                </FormControl>
                              </FormItem>
                            </div>
                          </div>
                          <FormField
                            control={form.control}
                            name={`providers.${index}.apiKey`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>API Key</FormLabel>
                                <FormControl>
                                  <Input
                                    type="password"
                                    placeholder="Enter API key"
                                    {...field}
                                    disabled={updateMutation.isPending}
                                  />
                                </FormControl>
                                <FormDescription>
                                  API key for {providerNames[provider.provider]}
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <div className="grid gap-4 md:grid-cols-2">
                            <FormField
                              control={form.control}
                              name={`providers.${index}.fromEmail`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>From Email</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="email"
                                      placeholder="noreply@sghs.so"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`providers.${index}.fromName`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>From Name</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="sGHS"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
                <FormField
                  control={form.control}
                  name="defaultProvider"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Default Provider</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={updateMutation.isPending}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select default provider" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {enabledProviders.map((provider) => (
                            <SelectItem key={provider.provider} value={provider.provider}>
                              {providerNames[provider.provider]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Default provider used when no specific assignment is made
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="securityEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Security Team Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="security@sghs.so"
                          {...field}
                          disabled={updateMutation.isPending}
                        />
                      </FormControl>
                      <FormDescription>
                        Email address for security alerts and notifications
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Provider Assignment Tab */}
          <TabsContent value="assignment" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Provider Assignment</CardTitle>
                <CardDescription>
                  Assign specific email providers for different types of emails.
                  Only enabled providers are available for assignment.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="providerAssignment.notifications"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>General Notifications</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={updateMutation.isPending || enabledProviders.length === 0}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select provider" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {enabledProviders.map((provider) => (
                            <SelectItem key={provider.provider} value={provider.provider}>
                              {providerNames[provider.provider]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Provider for general notification emails
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="providerAssignment.marketing"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Marketing Emails</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={updateMutation.isPending || enabledProviders.length === 0}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select provider" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {enabledProviders.map((provider) => (
                            <SelectItem key={provider.provider} value={provider.provider}>
                              {providerNames[provider.provider]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Provider for marketing and promotional emails
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="providerAssignment.securityAlerts"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Security Alerts</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={updateMutation.isPending || enabledProviders.length === 0}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select provider" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {enabledProviders.map((provider) => (
                            <SelectItem key={provider.provider} value={provider.provider}>
                              {providerNames[provider.provider]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Provider for security-related alerts and warnings
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="providerAssignment.systemUpdates"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>System Updates</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={updateMutation.isPending || enabledProviders.length === 0}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select provider" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {enabledProviders.map((provider) => (
                            <SelectItem key={provider.provider} value={provider.provider}>
                              {providerNames[provider.provider]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Provider for system update and maintenance notifications
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="providerAssignment.transactional"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Transactional Emails</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={updateMutation.isPending || enabledProviders.length === 0}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select provider" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {enabledProviders.map((provider) => (
                            <SelectItem key={provider.provider} value={provider.provider}>
                              {providerNames[provider.provider]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Provider for transactional emails (verification, receipts, etc.)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {enabledProviders.length === 0 && (
                  <div className="rounded-md bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 p-3">
                    <p className="text-sm text-amber-800 dark:text-amber-200">
                      <strong>Note:</strong> Enable at least one provider in the
                      Providers tab to assign them here.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Email Branding Tab */}
          <TabsContent value="branding" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Email Templates & Branding</CardTitle>
                <CardDescription>
                  Customize email templates, branding, and visual appearance.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="templates.frontendUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Frontend URL</FormLabel>
                      <FormControl>
                        <Input
                          type="url"
                          placeholder="https://admin.sghs.so"
                          {...field}
                          disabled={updateMutation.isPending}
                        />
                      </FormControl>
                      <FormDescription>
                        Base URL for links in email templates
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="templates.companyName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Name</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Stable Ghana Cedis (sGHS)"
                            {...field}
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Company name displayed in emails
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="templates.companyLogo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Logo URL</FormLabel>
                        <FormControl>
                          <Input
                            type="url"
                            placeholder="https://example.com/logo.png"
                            {...field}
                            value={field.value ?? ""}
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          URL to company logo for email headers (optional)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="templates.primaryColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary Color</FormLabel>
                        <FormControl>
                          <div className="flex gap-2">
                            <Input
                              type="color"
                              value={field.value}
                              onChange={(e) => field.onChange(e.target.value)}
                              className="w-20 h-10"
                              disabled={updateMutation.isPending}
                            />
                            <Input
                              placeholder="#0066CC"
                              value={field.value}
                              onChange={(e) => field.onChange(e.target.value)}
                              disabled={updateMutation.isPending}
                            />
                          </div>
                        </FormControl>
                        <FormDescription>
                          Primary brand color (hex format)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="templates.secondaryColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Secondary Color</FormLabel>
                        <FormControl>
                          <div className="flex gap-2">
                            <Input
                              type="color"
                              value={field.value}
                              onChange={(e) => field.onChange(e.target.value)}
                              className="w-20 h-10"
                              disabled={updateMutation.isPending}
                            />
                            <Input
                              placeholder="#00A86B"
                              value={field.value}
                              onChange={(e) => field.onChange(e.target.value)}
                              disabled={updateMutation.isPending}
                            />
                          </div>
                        </FormControl>
                        <FormDescription>
                          Secondary brand color (hex format)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="templates.emailSignature"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Signature</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Best regards,&#10;The sGHS Team"
                          rows={4}
                          {...field}
                          disabled={updateMutation.isPending}
                        />
                      </FormControl>
                      <FormDescription>
                        Default signature appended to all emails
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Email Templates Tab */}
          <TabsContent value="email-templates" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Email Templates</CardTitle>
                <CardDescription>
                  Create and manage HTML email templates for specific notification
                  alerts. Use HTML to customize the email design.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {Object.entries(emailTemplateInfo).map(([type, info]) => {
                    const template = localEmailTemplates[type] || {
                      type: type as EmailTemplateType,
                      subject: "",
                      html: "",
                      enabled: true,
                    };
                    return (
                      <AccordionItem
                        key={type}
                        value={type}
                        className="border rounded-lg px-4 mb-2"
                      >
                        <div className="flex items-center justify-between w-full">
                          {/* Left side - Template name and badges */}
                          <div className="flex items-center gap-3">
                            <div>
                              <div className="font-medium">{info.name}</div>
                              <div className="text-xs text-muted-foreground">
                                {info.description}
                              </div>
                            </div>
                            {template.enabled && (
                              <Badge variant="outline" className="text-xs">
                                Enabled
                              </Badge>
                            )}
                            {!template.enabled && (
                              <Badge variant="secondary" className="text-xs">
                                Disabled
                              </Badge>
                            )}
                          </div>
                          {/* Right side - Accordion arrow */}
                          <AccordionTrigger className="hover:no-underline [&>svg]:ml-0">
                            <span className="sr-only">Toggle template details</span>
                          </AccordionTrigger>
                        </div>
                        <AccordionContent>
                          <div className="space-y-4 pt-4">
                            <div className="flex items-center justify-between">
                              <FormLabel>Enable Template</FormLabel>
                              <Switch
                                checked={template.enabled}
                                onCheckedChange={(checked) =>
                                  handleUpdateEmailTemplate(
                                    type as EmailTemplateType,
                                    { enabled: checked }
                                  )
                                }
                                disabled={updateMutation.isPending}
                              />
                            </div>
                            <div>
                              <FormLabel>Email Subject</FormLabel>
                              <Input
                                placeholder="Enter email subject"
                                value={template.subject}
                                onChange={(e) =>
                                  handleUpdateEmailTemplate(
                                    type as EmailTemplateType,
                                    { subject: e.target.value }
                                  )
                                }
                                disabled={updateMutation.isPending}
                                className="mt-2"
                              />
                              <FormDescription className="mt-1">
                                Subject line for this email template
                              </FormDescription>
                            </div>
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <FormLabel>HTML Content</FormLabel>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    setPreviewTemplate(
                                      previewTemplate === type
                                        ? null
                                        : (type as EmailTemplateType)
                                    )
                                  }
                                  disabled={updateMutation.isPending}
                                >
                                  <Eye className="h-4 w-4 mr-2" />
                                  {previewTemplate === type ? "Hide" : "Preview"}
                                </Button>
                              </div>
                              {previewTemplate === type ? (
                                <div className="border rounded-lg p-4 bg-muted/50 min-h-[400px]">
                                  <div
                                    dangerouslySetInnerHTML={{
                                      __html: template.html || "<p>No content</p>",
                                    }}
                                    className="prose prose-sm max-w-none"
                                  />
                                </div>
                              ) : (
                                <Textarea
                                  placeholder="<!DOCTYPE html>
<html>
<head>
  <meta charset='utf-8'>
  <title>Email Template</title>
</head>
<body>
  <h1>Your email content here</h1>
  <p>Use HTML to design your email template.</p>
</body>
</html>"
                                  value={template.html}
                                  onChange={(e) =>
                                    handleUpdateEmailTemplate(
                                      type as EmailTemplateType,
                                      { html: e.target.value }
                                    )
                                  }
                                  disabled={updateMutation.isPending}
                                  className="font-mono text-sm min-h-[400px]"
                                  rows={20}
                                />
                              )}
                              <FormDescription className="mt-1">
                                HTML content for the email body. Use variables like{" "}
                                <code className="text-xs bg-muted px-1 py-0.5 rounded">
                                  {"{{variableName}}"}
                                </code>{" "}
                                for dynamic content.
                              </FormDescription>
                            </div>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    );
                  })}
                </Accordion>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Email Preferences Tab */}
          <TabsContent value="preferences" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Email Preferences</CardTitle>
                <CardDescription>
                  Configure which types of emails are sent to users.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="preferences.enableNotifications"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Enable Notifications
                        </FormLabel>
                        <FormDescription>
                          Send general notification emails to users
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
                  name="preferences.enableMarketing"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Enable Marketing Emails
                        </FormLabel>
                        <FormDescription>
                          Send marketing and promotional emails to users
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
                  name="preferences.enableSecurityAlerts"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Enable Security Alerts
                        </FormLabel>
                        <FormDescription>
                          Send security-related alerts and warnings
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
                  name="preferences.enableSystemUpdates"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Enable System Updates
                        </FormLabel>
                        <FormDescription>
                          Send system update and maintenance notifications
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
        </Tabs>
      </form>
    </Form>
  );
}
