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
import {
  EmailTemplateResponse,
  CreateEmailTemplateDto,
  UpdateEmailTemplateDto,
} from "@/services/mail.service";
import {
  useEmailTemplates,
  useCreateEmailTemplate,
  useUpdateEmailTemplate,
  useDeleteEmailTemplate,
} from "@/hooks/use-email-templates";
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
import { Save, RotateCcw, Mail, Palette, Bell, Plus, Trash2, FileText, Eye, Loader } from "lucide-react";
import { toast } from "sonner";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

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
  templates: EmailTemplateResponse[];
}

export function EmailSettingsForm({
  settings,
  templates: initialTemplates,
}: EmailSettingsFormProps) {
  const updateMutation = useUpdateEmailSettings();
  const createTemplateMutation = useCreateEmailTemplate();
  const updateTemplateMutation = useUpdateEmailTemplate();
  const deleteTemplateMutation = useDeleteEmailTemplate();
  const { data: templates = initialTemplates, isLoading, error } = useEmailTemplates(initialTemplates);

  // Debug: Log templates data (remove in production)
  React.useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('[Email Templates] Initial templates:', initialTemplates);
      console.log('[Email Templates] Current templates:', templates);
      console.log('[Email Templates] Loading:', isLoading);
      console.log('[Email Templates] Error:', error);
    }
  }, [initialTemplates, templates, isLoading, error]);

  const [hasChanges, setHasChanges] = useState(false);
  const [localProviders, setLocalProviders] = useState<EmailProviderConfig[]>(
    settings.providers
  );
  const [localEmailTemplates, setLocalEmailTemplates] = useState<Record<string, EmailTemplate>>(
    settings.templates || {}
  );
  const [previewTemplate, setPreviewTemplate] = useState<string | null>(null);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);

  const form = useForm<EmailSettingsFormData>({
    resolver: zodResolver(emailSettingsSchema),
    defaultValues: {
      providers: settings.providers,
      defaultProvider: settings.defaultProvider,
      securityEmail: settings.securityEmail,
      providerAssignment: settings.providerAssignment,
      templates: {
        frontendUrl: settings.branding.frontendUrl,
        emailSignature: settings.branding.emailSignature ?? "",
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

  // Map backend template to frontend format
  const mapBackendTemplateToFrontend = (
    backendTemplate: EmailTemplateResponse
  ): EmailTemplate | null => {
    // Map backend templateType to frontend EmailTemplateType
    // For now, we'll handle templates that match our frontend types
    const typeMap: Record<string, EmailTemplateType> = {
      SIGNUP: "email_verification",
      PASSWORD_RESET: "password_reset",
      PASSWORD_CHANGED: "auth_password_changed",
      // Add more mappings as needed
    };

    const frontendType = backendTemplate.templateType
      ? typeMap[backendTemplate.templateType] || null
      : null;

    if (!frontendType) return null;

    return {
      type: frontendType,
      subject: backendTemplate.subject,
      html: backendTemplate.content,
      enabled: backendTemplate.isEnabled,
    };
  };

  // Get template by type from backend templates
  const getBackendTemplateByType = (
    type: EmailTemplateType
  ): EmailTemplateResponse | null => {
    const typeMap: Record<EmailTemplateType, string> = {
      email_verification: "SIGNUP",
      password_reset: "PASSWORD_RESET",
      auth_password_changed: "PASSWORD_CHANGED",
      // Add more mappings as needed
      kyc_approved: "",
      kyc_action_required: "",
      fiat_deposit_received: "",
      mint_success: "",
      redemption_initiated: "",
      fiat_disbursed: "",
      new_login_alert: "",
      monthly_attestation: "",
      auth_otp_code: "",
      auth_magic_link: "",
      auth_device_verify: "",
    };

    const backendType = typeMap[type];
    if (!backendType) return null;

    return (
      templates.find((t) => t.templateType === backendType) || null
    );
  };

  // Get description for a backend template type
  const getTemplateDescription = (backendTemplateType: string | null): string | null => {
    if (!backendTemplateType) return null;

    // Map backend template types to frontend types to get descriptions
    const backendToFrontendMap: Record<string, EmailTemplateType> = {
      SIGNUP: "email_verification",
      EMAIL_VERIFICATION: "email_verification",
      WELCOME: "email_verification", // Welcome can use email_verification description
      PASSWORD_RESET: "password_reset",
      PASSWORD_CHANGED: "auth_password_changed",
      PASSWORD_RESET_CONFIRMATION: "password_reset",
      PASSWORD_EXPIRY_WARNING: "password_reset",
      ACCOUNT_LOCKED: "new_login_alert",
      KYC_APPROVAL: "kyc_approved",
      KYC_REJECTION: "kyc_action_required",
      KYC_ACTION_REQUIRED: "kyc_action_required",
      KYC_SUBMISSION: "kyc_approved", // Use kyc_approved description
      KYC_RESUBMISSION: "kyc_action_required",
      KYC_STEP_COMPLETED: "kyc_approved",
      KYC_STEP_FAILED: "kyc_action_required",
      BUSINESS_KYC_SUBMISSION: "kyc_approved",
      BUSINESS_KYC_APPROVAL: "kyc_approved",
      BUSINESS_KYC_REJECTION: "kyc_action_required",
      FIAT_DEPOSIT_RECEIVED: "fiat_deposit_received",
      MINT_SUCCESS: "mint_success",
      REDEMPTION_INITIATED: "redemption_initiated",
      FIAT_DISBURSED: "fiat_disbursed",
      NEW_LOGIN_ALERT: "new_login_alert",
      SUPER_ADMIN_LOGIN_NOTIFICATION: "new_login_alert",
      MONTHLY_ATTESTATION: "monthly_attestation",
      AUTH_OTP_CODE: "auth_otp_code",
      AUTH_MAGIC_LINK: "auth_magic_link",
      AUTH_DEVICE_VERIFY: "auth_device_verify",
      SECURITY_ALERT_INFO: "new_login_alert",
      SECURITY_ALERT_WARNING: "new_login_alert",
      SECURITY_ALERT_CRITICAL: "new_login_alert",
      SUSPICIOUS_ACTIVITY_ALERT: "new_login_alert",
      MFA_SETUP_REMINDER: "auth_otp_code",
    };

    const frontendType = backendToFrontendMap[backendTemplateType];
    if (!frontendType) return null;

    return emailTemplateInfo[frontendType]?.description || null;
  };

  const handleUpdateEmailTemplate = async (
    type: EmailTemplateType,
    updates: Partial<EmailTemplate>
  ) => {
    const backendTemplate = getBackendTemplateByType(type);

    if (backendTemplate) {
      // Update existing template
      const updateDto: UpdateEmailTemplateDto = {};
      if (updates.subject !== undefined) updateDto.subject = updates.subject;
      if (updates.html !== undefined) updateDto.content = updates.html;
      if (updates.enabled !== undefined) updateDto.isEnabled = updates.enabled;

      await updateTemplateMutation.mutateAsync({
        id: backendTemplate.id,
        dto: updateDto,
      });
    } else {
      // Create new template
      const typeMap: Record<EmailTemplateType, string> = {
        email_verification: "SIGNUP",
        password_reset: "PASSWORD_RESET",
        auth_password_changed: "PASSWORD_CHANGED",
        kyc_approved: "",
        kyc_action_required: "",
        fiat_deposit_received: "",
        mint_success: "",
        redemption_initiated: "",
        fiat_disbursed: "",
        new_login_alert: "",
        monthly_attestation: "",
        auth_otp_code: "",
        auth_magic_link: "",
        auth_device_verify: "",
      };

      const backendType = typeMap[type];
      if (!backendType) {
        toast.error("Template type not supported for backend creation");
        return;
      }

      const createDto: CreateEmailTemplateDto = {
        title: emailTemplateInfo[type].name,
        subject: updates.subject || "",
        content: updates.html || "",
        isEnabled: updates.enabled ?? true,
        templateType: backendType as any,
      };

      await createTemplateMutation.mutateAsync(createDto);
    }

    // Update local state for immediate UI feedback
    setLocalEmailTemplates((prev) => ({
      ...prev,
      [type]: {
        ...prev[type],
        type,
        subject: prev[type]?.subject || updates.subject || "",
        html: prev[type]?.html || updates.html || "",
        enabled: prev[type]?.enabled ?? updates.enabled ?? true,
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
                          value={field.value ?? ""}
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
            {/* All Backend Templates Section */}
            <Card>
              <CardHeader>
                <CardTitle>Email Templates from Database</CardTitle>
                <CardDescription>
                  Manage email templates stored in the database. Templates are automatically used when sending emails.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading && initialTemplates.length === 0 ? (
                  <div className="text-center py-8">
                    <Loader className="h-6 w-6 animate-spin text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground">Loading email templates...</p>
                  </div>
                ) : error && templates.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-destructive mb-2">Failed to load email templates</p>
                    <p className="text-sm text-muted-foreground">
                      {error instanceof Error ? error.message : "Unknown error"}
                    </p>
                  </div>
                ) : templates.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <p className="mb-2">No email templates found.</p>
                    <p className="text-sm">Create one using the form below.</p>
                  </div>
                ) : (
                  <Accordion type="single" collapsible className="w-full">
                    {templates.map((backendTemplate) => {
                      const isEditing = editingTemplateId === backendTemplate.id;
                      return (
                        <AccordionItem
                          key={backendTemplate.id}
                          value={backendTemplate.id}
                          className="border rounded-lg px-4 mb-2"
                        >
                          <div className="flex items-center justify-between w-full">
                            <div className="flex items-center gap-3 flex-1">
                              <div className="flex-1">
                                <div className="font-medium">{backendTemplate.title}</div>
                                <div className="text-xs text-muted-foreground">
                                  Type: {backendTemplate.templateType || "Custom"}
                                </div>
                                {(backendTemplate.description ||
                                  getTemplateDescription(backendTemplate.templateType)) && (
                                  <div className="text-sm text-muted-foreground mt-1">
                                    {backendTemplate.description ||
                                      getTemplateDescription(backendTemplate.templateType)}
                                  </div>
                                )}
                              </div>
                              {backendTemplate.isEnabled && (
                                <Badge variant="outline" className="text-xs">
                                  Enabled
                                </Badge>
                              )}
                              {!backendTemplate.isEnabled && (
                                <Badge variant="secondary" className="text-xs">
                                  Disabled
                                </Badge>
                              )}
                            </div>
                            <AccordionTrigger className="hover:no-underline [&>svg]:ml-0">
                              <span className="sr-only">Toggle template details</span>
                            </AccordionTrigger>
                          </div>
                          <AccordionContent>
                            <div className="space-y-4 pt-4">
                              <div className="flex items-center justify-between">
                                <FormLabel>Enable Template</FormLabel>
                                <Switch
                                  checked={backendTemplate.isEnabled}
                                  onCheckedChange={async (checked) => {
                                    await updateTemplateMutation.mutateAsync({
                                      id: backendTemplate.id,
                                      dto: { isEnabled: checked },
                                    });
                                  }}
                                  disabled={
                                    updateTemplateMutation.isPending ||
                                    deleteTemplateMutation.isPending
                                  }
                                />
                              </div>
                              <div>
                                <FormLabel>Description</FormLabel>
                                <Textarea
                                  value={backendTemplate.description || getTemplateDescription(backendTemplate.templateType) || ""}
                                  onChange={async (e) => {
                                    await updateTemplateMutation.mutateAsync({
                                      id: backendTemplate.id,
                                      dto: { description: e.target.value || undefined },
                                    });
                                  }}
                                  placeholder={getTemplateDescription(backendTemplate.templateType) || "Enter template description"}
                                  disabled={
                                    updateTemplateMutation.isPending ||
                                    deleteTemplateMutation.isPending
                                  }
                                  className="mt-2"
                                  rows={3}
                                />
                                <FormDescription className="mt-1">
                                  {backendTemplate.templateType 
                                    ? "You can customize this description or leave it empty to use the default description for this template type."
                                    : "Describe what this template is used for."}
                                </FormDescription>
                              </div>
                              <div>
                                <FormLabel>Title</FormLabel>
                                <Input
                                  value={backendTemplate.title}
                                  onChange={async (e) => {
                                    await updateTemplateMutation.mutateAsync({
                                      id: backendTemplate.id,
                                      dto: { title: e.target.value },
                                    });
                                  }}
                                  disabled={
                                    updateTemplateMutation.isPending ||
                                    deleteTemplateMutation.isPending
                                  }
                                  className="mt-2"
                                />
                              </div>
                              <div>
                                <FormLabel>Template Type (Optional)</FormLabel>
                                <Select
                                  value={backendTemplate.templateType || "none"}
                                  onValueChange={async (value) => {
                                    await updateTemplateMutation.mutateAsync({
                                      id: backendTemplate.id,
                                      dto: { templateType: value === "none" ? undefined : value },
                                    });
                                  }}
                                  disabled={
                                    updateTemplateMutation.isPending ||
                                    deleteTemplateMutation.isPending
                                  }
                                >
                                  <SelectTrigger className="mt-2">
                                    <SelectValue placeholder="Select template type (optional)" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="none">None (Custom Template)</SelectItem>
                                    <SelectItem value="SIGNUP">SIGNUP</SelectItem>
                                    <SelectItem value="WELCOME">WELCOME</SelectItem>
                                    <SelectItem value="EMAIL_VERIFICATION">EMAIL_VERIFICATION</SelectItem>
                                    <SelectItem value="PASSWORD_RESET">PASSWORD_RESET</SelectItem>
                                    <SelectItem value="ACCOUNT_LOCKED">ACCOUNT_LOCKED</SelectItem>
                                    <SelectItem value="PASSWORD_CHANGED">PASSWORD_CHANGED</SelectItem>
                                    <SelectItem value="PASSWORD_RESET_CONFIRMATION">PASSWORD_RESET_CONFIRMATION</SelectItem>
                                    <SelectItem value="PASSWORD_EXPIRY_WARNING">PASSWORD_EXPIRY_WARNING</SelectItem>
                                    <SelectItem value="SECURITY_ALERT_INFO">SECURITY_ALERT_INFO</SelectItem>
                                    <SelectItem value="SECURITY_ALERT_WARNING">SECURITY_ALERT_WARNING</SelectItem>
                                    <SelectItem value="SECURITY_ALERT_CRITICAL">SECURITY_ALERT_CRITICAL</SelectItem>
                                    <SelectItem value="SUPER_ADMIN_LOGIN_NOTIFICATION">SUPER_ADMIN_LOGIN_NOTIFICATION</SelectItem>
                                    <SelectItem value="NEW_LOGIN_ALERT">NEW_LOGIN_ALERT</SelectItem>
                                    <SelectItem value="SUSPICIOUS_ACTIVITY_ALERT">SUSPICIOUS_ACTIVITY_ALERT</SelectItem>
                                    <SelectItem value="MFA_SETUP_REMINDER">MFA_SETUP_REMINDER</SelectItem>
                                    <SelectItem value="AUTH_OTP_CODE">AUTH_OTP_CODE</SelectItem>
                                    <SelectItem value="AUTH_MAGIC_LINK">AUTH_MAGIC_LINK</SelectItem>
                                    <SelectItem value="AUTH_DEVICE_VERIFY">AUTH_DEVICE_VERIFY</SelectItem>
                                    <SelectItem value="KYC_SUBMISSION">KYC_SUBMISSION</SelectItem>
                                    <SelectItem value="KYC_RESUBMISSION">KYC_RESUBMISSION</SelectItem>
                                    <SelectItem value="KYC_APPROVAL">KYC_APPROVAL</SelectItem>
                                    <SelectItem value="KYC_REJECTION">KYC_REJECTION</SelectItem>
                                    <SelectItem value="KYC_ACTION_REQUIRED">KYC_ACTION_REQUIRED</SelectItem>
                                    <SelectItem value="KYC_STEP_COMPLETED">KYC_STEP_COMPLETED</SelectItem>
                                    <SelectItem value="KYC_STEP_FAILED">KYC_STEP_FAILED</SelectItem>
                                    <SelectItem value="BUSINESS_KYC_SUBMISSION">BUSINESS_KYC_SUBMISSION</SelectItem>
                                    <SelectItem value="BUSINESS_KYC_APPROVAL">BUSINESS_KYC_APPROVAL</SelectItem>
                                    <SelectItem value="BUSINESS_KYC_REJECTION">BUSINESS_KYC_REJECTION</SelectItem>
                                    <SelectItem value="FIAT_DEPOSIT_RECEIVED">FIAT_DEPOSIT_RECEIVED</SelectItem>
                                    <SelectItem value="MINT_SUCCESS">MINT_SUCCESS</SelectItem>
                                    <SelectItem value="REDEMPTION_INITIATED">REDEMPTION_INITIATED</SelectItem>
                                    <SelectItem value="FIAT_DISBURSED">FIAT_DISBURSED</SelectItem>
                                    <SelectItem value="MONTHLY_ATTESTATION">MONTHLY_ATTESTATION</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormDescription className="mt-1">
                                  System templates are automatically used. Leave empty for custom templates.
                                </FormDescription>
                              </div>
                              <div>
                                <FormLabel>Email Subject</FormLabel>
                                <Input
                                  value={backendTemplate.subject}
                                  onChange={async (e) => {
                                    await updateTemplateMutation.mutateAsync({
                                      id: backendTemplate.id,
                                      dto: { subject: e.target.value },
                                    });
                                  }}
                                  disabled={
                                    updateTemplateMutation.isPending ||
                                    deleteTemplateMutation.isPending
                                  }
                                  className="mt-2"
                                />
                              </div>
                              <div>
                                <div className="flex items-center justify-between mb-2">
                                  <FormLabel>HTML Content</FormLabel>
                                  <div className="flex gap-2">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        setPreviewTemplate(
                                          previewTemplate === backendTemplate.id
                                            ? null
                                            : backendTemplate.id
                                        )
                                      }
                                      disabled={
                                        updateTemplateMutation.isPending ||
                                        deleteTemplateMutation.isPending
                                      }
                                    >
                                      <Eye className="h-4 w-4 mr-2" />
                                      {previewTemplate === backendTemplate.id
                                        ? "Hide"
                                        : "Preview"}
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="destructive"
                                      size="sm"
                                      onClick={async () => {
                                        if (
                                          confirm(
                                            `Are you sure you want to delete "${backendTemplate.title}"?`
                                          )
                                        ) {
                                          await deleteTemplateMutation.mutateAsync(
                                            backendTemplate.id
                                          );
                                        }
                                      }}
                                      disabled={
                                        updateTemplateMutation.isPending ||
                                        deleteTemplateMutation.isPending
                                      }
                                    >
                                      <Trash2 className="h-4 w-4 mr-2" />
                                      Delete
                                    </Button>
                                  </div>
                                </div>
                                {previewTemplate === backendTemplate.id ? (
                                  <div className="border rounded-lg p-4 bg-muted/50 min-h-[400px]">
                                    <div
                                      dangerouslySetInnerHTML={{
                                        __html:
                                          backendTemplate.content || "<p>No content</p>",
                                      }}
                                      className="prose prose-sm max-w-none"
                                    />
                                  </div>
                                ) : (
                                  <Textarea
                                    value={backendTemplate.content ?? ""}
                                    onChange={async (e) => {
                                      await updateTemplateMutation.mutateAsync({
                                        id: backendTemplate.id,
                                        dto: { content: e.target.value },
                                      });
                                    }}
                                    disabled={
                                      updateTemplateMutation.isPending ||
                                      deleteTemplateMutation.isPending
                                    }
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
                )}
              </CardContent>
            </Card>

            {/* Create New Template Section */}
            <Card>
              <CardHeader>
                <CardTitle>Create New Email Template</CardTitle>
                <CardDescription>
                  Create a new email template for system notifications.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <FormLabel>Template Title</FormLabel>
                    <Input
                      placeholder="e.g., Welcome Email"
                      id="new-template-title"
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <FormLabel>Template Type (Optional)</FormLabel>
                    <Select defaultValue="none">
                      <SelectTrigger className="mt-2" id="new-template-type">
                        <SelectValue placeholder="Select template type (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None (Custom Template)</SelectItem>
                        <SelectItem value="SIGNUP">SIGNUP</SelectItem>
                        <SelectItem value="WELCOME">WELCOME</SelectItem>
                        <SelectItem value="EMAIL_VERIFICATION">EMAIL_VERIFICATION</SelectItem>
                        <SelectItem value="PASSWORD_RESET">PASSWORD_RESET</SelectItem>
                        <SelectItem value="ACCOUNT_LOCKED">ACCOUNT_LOCKED</SelectItem>
                        <SelectItem value="PASSWORD_CHANGED">PASSWORD_CHANGED</SelectItem>
                        <SelectItem value="PASSWORD_RESET_CONFIRMATION">PASSWORD_RESET_CONFIRMATION</SelectItem>
                        <SelectItem value="PASSWORD_EXPIRY_WARNING">PASSWORD_EXPIRY_WARNING</SelectItem>
                        <SelectItem value="SECURITY_ALERT_INFO">SECURITY_ALERT_INFO</SelectItem>
                        <SelectItem value="SECURITY_ALERT_WARNING">SECURITY_ALERT_WARNING</SelectItem>
                        <SelectItem value="SECURITY_ALERT_CRITICAL">SECURITY_ALERT_CRITICAL</SelectItem>
                        <SelectItem value="SUPER_ADMIN_LOGIN_NOTIFICATION">SUPER_ADMIN_LOGIN_NOTIFICATION</SelectItem>
                        <SelectItem value="NEW_LOGIN_ALERT">NEW_LOGIN_ALERT</SelectItem>
                        <SelectItem value="SUSPICIOUS_ACTIVITY_ALERT">SUSPICIOUS_ACTIVITY_ALERT</SelectItem>
                        <SelectItem value="MFA_SETUP_REMINDER">MFA_SETUP_REMINDER</SelectItem>
                        <SelectItem value="AUTH_OTP_CODE">AUTH_OTP_CODE</SelectItem>
                        <SelectItem value="AUTH_MAGIC_LINK">AUTH_MAGIC_LINK</SelectItem>
                        <SelectItem value="AUTH_DEVICE_VERIFY">AUTH_DEVICE_VERIFY</SelectItem>
                        <SelectItem value="KYC_SUBMISSION">KYC_SUBMISSION</SelectItem>
                        <SelectItem value="KYC_RESUBMISSION">KYC_RESUBMISSION</SelectItem>
                        <SelectItem value="KYC_APPROVAL">KYC_APPROVAL</SelectItem>
                        <SelectItem value="KYC_REJECTION">KYC_REJECTION</SelectItem>
                        <SelectItem value="KYC_ACTION_REQUIRED">KYC_ACTION_REQUIRED</SelectItem>
                        <SelectItem value="KYC_STEP_COMPLETED">KYC_STEP_COMPLETED</SelectItem>
                        <SelectItem value="KYC_STEP_FAILED">KYC_STEP_FAILED</SelectItem>
                        <SelectItem value="BUSINESS_KYC_SUBMISSION">BUSINESS_KYC_SUBMISSION</SelectItem>
                        <SelectItem value="BUSINESS_KYC_APPROVAL">BUSINESS_KYC_APPROVAL</SelectItem>
                        <SelectItem value="BUSINESS_KYC_REJECTION">BUSINESS_KYC_REJECTION</SelectItem>
                        <SelectItem value="FIAT_DEPOSIT_RECEIVED">FIAT_DEPOSIT_RECEIVED</SelectItem>
                        <SelectItem value="MINT_SUCCESS">MINT_SUCCESS</SelectItem>
                        <SelectItem value="REDEMPTION_INITIATED">REDEMPTION_INITIATED</SelectItem>
                        <SelectItem value="FIAT_DISBURSED">FIAT_DISBURSED</SelectItem>
                        <SelectItem value="MONTHLY_ATTESTATION">MONTHLY_ATTESTATION</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription className="mt-1">
                      System templates are automatically used. Leave empty for custom templates.
                    </FormDescription>
                  </div>
                  <div>
                    <FormLabel>Description (Optional)</FormLabel>
                    <Textarea
                      placeholder="Describe what this template is used for"
                      id="new-template-description"
                      className="mt-2"
                      rows={3}
                    />
                    <FormDescription className="mt-1">
                      Optional description of what this template is used for.
                    </FormDescription>
                  </div>
                  <div>
                    <FormLabel>Email Subject</FormLabel>
                    <Input
                      placeholder="Enter email subject"
                      id="new-template-subject"
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <FormLabel>HTML Content</FormLabel>
                    <Textarea
                      placeholder="<!DOCTYPE html>..."
                      id="new-template-content"
                      className="font-mono text-sm min-h-[200px] mt-2"
                      rows={10}
                    />
                  </div>
                  <Button
                    type="button"
                    onClick={async () => {
                      const titleInput = document.getElementById(
                        "new-template-title"
                      ) as HTMLInputElement;
                      const typeInput = document.getElementById(
                        "new-template-type"
                      ) as HTMLSelectElement;
                      const descriptionInput = document.getElementById(
                        "new-template-description"
                      ) as HTMLTextAreaElement;
                      const subjectInput = document.getElementById(
                        "new-template-subject"
                      ) as HTMLInputElement;
                      const contentInput = document.getElementById(
                        "new-template-content"
                      ) as HTMLTextAreaElement;

                      if (!titleInput?.value || !subjectInput?.value || !contentInput?.value) {
                        toast.error("Please fill in all required fields");
                        return;
                      }

                      const createDto: CreateEmailTemplateDto = {
                        title: titleInput.value,
                        subject: subjectInput.value,
                        content: contentInput.value,
                        description: descriptionInput?.value || undefined,
                        isEnabled: true,
                        templateType: typeInput?.value === "none" ? undefined : typeInput?.value || undefined,
                      };

                      try {
                        await createTemplateMutation.mutateAsync(createDto);
                        // Clear form
                        titleInput.value = "";
                        subjectInput.value = "";
                        contentInput.value = "";
                        if (descriptionInput) descriptionInput.value = "";
                        if (typeInput) typeInput.value = "none";
                        toast.success("Template created successfully");
                      } catch (error) {
                        console.error("Failed to create template:", error);
                      }
                    }}
                    disabled={createTemplateMutation.isPending}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Template
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Legacy Frontend Templates Section (for reference) */}
            <Card>
              <CardHeader>
                <CardTitle>System Template Types</CardTitle>
                <CardDescription>
                  These are the predefined template types. Create templates with matching types above to use them.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {Object.entries(emailTemplateInfo).map(([type, info]) => {
                    // Try to get template from backend first, then fallback to local
                    const backendTemplate = getBackendTemplateByType(
                      type as EmailTemplateType
                    );
                    const frontendTemplate = backendTemplate
                      ? mapBackendTemplateToFrontend(backendTemplate)
                      : null;

                    const template =
                      frontendTemplate ||
                      localEmailTemplates[type] || {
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
                            {backendTemplate && (
                              <Badge variant="default" className="text-xs">
                                Saved
                              </Badge>
                            )}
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
                                disabled={
                                  updateMutation.isPending ||
                                  createTemplateMutation.isPending ||
                                  updateTemplateMutation.isPending
                                }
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
                                disabled={
                                  updateMutation.isPending ||
                                  createTemplateMutation.isPending ||
                                  updateTemplateMutation.isPending
                                }
                                className="mt-2"
                              />
                              <FormDescription className="mt-1">
                                Subject line for this email template
                                {backendTemplate && (
                                  <span className="ml-2 text-xs text-muted-foreground">
                                    (ID: {backendTemplate.id})
                                  </span>
                                )}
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
                                      previewTemplate === `legacy-${type}`
                                        ? null
                                        : `legacy-${type}`
                                    )
                                  }
                                  disabled={
                                    updateMutation.isPending ||
                                    createTemplateMutation.isPending ||
                                    updateTemplateMutation.isPending
                                  }
                                >
                                  <Eye className="h-4 w-4 mr-2" />
                                  {previewTemplate === `legacy-${type}` ? "Hide" : "Preview"}
                                </Button>
                              </div>
                              {previewTemplate === `legacy-${type}` ? (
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
                                  disabled={
                                    updateMutation.isPending ||
                                    createTemplateMutation.isPending ||
                                    updateTemplateMutation.isPending
                                  }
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
