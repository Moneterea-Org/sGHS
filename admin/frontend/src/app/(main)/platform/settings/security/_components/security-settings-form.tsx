"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SecuritySettings, UpdateSecurityPolicyDto } from "@/types/settings/security";
import { useUpdateSecurityPolicy, useResetSecurityPolicies } from "@/hooks/settings/use-security-settings";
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
import { Separator } from "@/components/ui/separator";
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
import { Save, RotateCcw, Shield, Lock, Network, Globe, Clock, UserX, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { ArrayInput } from "./array-input";
import { Checkbox } from "@/components/ui/checkbox";

// Zod schema for SecurityPolicy
const securityPolicySchema = z.object({
  // MFA
  mfaRequired: z.boolean(),
  requireHardwareKey: z.boolean(),

  // IP Restrictions
  ipWhitelistEnabled: z.boolean(),
  allowedIPs: z.array(z.string()),

  // Geographic Restrictions
  geoRestrictionEnabled: z.boolean(),
  allowedCountries: z.array(z.string()),
  blockVPNs: z.boolean(),

  // Session Management (stored as minutes in form, converted to ms on submit)
  maxSessionDuration: z.number().min(1), // min 1 minute
  idleTimeout: z.number().min(1), // min 1 minute
  maxConcurrentSessions: z.number().min(1),

  // Security
  requireReauthForCritical: z.boolean(),
  reauthValidityWindow: z.number().min(1), // min 1 minute

  // Proxies & VPN
  trustedProxies: z.array(z.string()),
  vpnCheckEnabled: z.boolean(),

  // Password Policies
  maxFailedLoginAttempts: z.number().min(1).max(10),
  accountLockDurationMinutes: z.number().min(1).max(1440),
  autoUnlockAfterLockout: z.boolean(),
  notifyOnAccountLockout: z.boolean(),
  minPasswordLength: z.number().min(6).max(32),
  passwordExpiryDays: z.number().min(0),
    requireUppercase: z.boolean(),
    requireLowercase: z.boolean(),
  requireNumber: z.boolean(),
  requireSpecialChar: z.boolean(),

  // Business Hours (Normal Staff only)
  businessHoursOnly: z.boolean().optional(),
  allowedHoursStart: z.number().min(0).max(23).nullable().optional(),
  allowedHoursEnd: z.number().min(0).max(23).nullable().optional(),
  allowedDays: z.array(z.number().min(1).max(7)).optional(),
  timezone: z.string().nullable().optional(),
});

type SecurityPolicyFormData = z.infer<typeof securityPolicySchema>;

interface SecuritySettingsFormProps {
  settings: SecuritySettings;
}

// Helper to convert milliseconds to minutes for display
const msToMinutes = (ms: number): number => Math.round(ms / 60000);
const minutesToMs = (minutes: number): number => minutes * 60000;

// Helper to convert milliseconds to hours for display
const msToHours = (ms: number): number => Math.round(ms / 3600000);
const hoursToMs = (hours: number): number => hours * 3600000;

export function SecuritySettingsForm({ settings }: SecuritySettingsFormProps) {
  const [activeTab, setActiveTab] = useState<"super_admin" | "normal_staff">("super_admin");
  const superAdminUpdateMutation = useUpdateSecurityPolicy("super_admin");
  const normalStaffUpdateMutation = useUpdateSecurityPolicy("normal_staff");
  const resetMutation = useResetSecurityPolicies();

  const currentPolicy = activeTab === "super_admin" ? settings.superAdmin : settings.normalStaff;

  const form = useForm<SecurityPolicyFormData>({
    resolver: zodResolver(securityPolicySchema),
    defaultValues: {
      mfaRequired: currentPolicy.mfaRequired,
      requireHardwareKey: currentPolicy.requireHardwareKey,
      ipWhitelistEnabled: currentPolicy.ipWhitelistEnabled,
      allowedIPs: currentPolicy.allowedIPs || [],
      geoRestrictionEnabled: currentPolicy.geoRestrictionEnabled,
      allowedCountries: currentPolicy.allowedCountries || [],
      blockVPNs: currentPolicy.blockVPNs,
      maxSessionDuration: msToMinutes(currentPolicy.maxSessionDuration),
      idleTimeout: msToMinutes(currentPolicy.idleTimeout),
      maxConcurrentSessions: currentPolicy.maxConcurrentSessions,
      requireReauthForCritical: currentPolicy.requireReauthForCritical,
      reauthValidityWindow: msToMinutes(currentPolicy.reauthValidityWindow),
      trustedProxies: currentPolicy.trustedProxies || [],
      vpnCheckEnabled: currentPolicy.vpnCheckEnabled,
      maxFailedLoginAttempts: currentPolicy.maxFailedLoginAttempts,
      accountLockDurationMinutes: currentPolicy.accountLockDurationMinutes,
      autoUnlockAfterLockout: currentPolicy.autoUnlockAfterLockout,
      notifyOnAccountLockout: currentPolicy.notifyOnAccountLockout,
      minPasswordLength: currentPolicy.minPasswordLength,
      passwordExpiryDays: currentPolicy.passwordExpiryDays,
      requireUppercase: currentPolicy.requireUppercase,
      requireLowercase: currentPolicy.requireLowercase,
      requireNumber: currentPolicy.requireNumber,
      requireSpecialChar: currentPolicy.requireSpecialChar,
      businessHoursOnly: currentPolicy.businessHoursOnly ?? false,
      allowedHoursStart: currentPolicy.allowedHoursStart ?? null,
      allowedHoursEnd: currentPolicy.allowedHoursEnd ?? null,
      allowedDays: currentPolicy.allowedDays || [1, 2, 3, 4, 5],
      timezone: currentPolicy.timezone ?? null,
    },
  });

  // Reset form when switching tabs
  React.useEffect(() => {
    const policy = activeTab === "super_admin" ? settings.superAdmin : settings.normalStaff;
    form.reset({
      mfaRequired: policy.mfaRequired,
      requireHardwareKey: policy.requireHardwareKey,
      ipWhitelistEnabled: policy.ipWhitelistEnabled,
      allowedIPs: policy.allowedIPs || [],
      geoRestrictionEnabled: policy.geoRestrictionEnabled,
      allowedCountries: policy.allowedCountries || [],
      blockVPNs: policy.blockVPNs,
      maxSessionDuration: msToMinutes(policy.maxSessionDuration),
      idleTimeout: msToMinutes(policy.idleTimeout),
      maxConcurrentSessions: policy.maxConcurrentSessions,
      requireReauthForCritical: policy.requireReauthForCritical,
      reauthValidityWindow: msToMinutes(policy.reauthValidityWindow),
      trustedProxies: policy.trustedProxies || [],
      vpnCheckEnabled: policy.vpnCheckEnabled,
      maxFailedLoginAttempts: policy.maxFailedLoginAttempts,
      accountLockDurationMinutes: policy.accountLockDurationMinutes,
      autoUnlockAfterLockout: policy.autoUnlockAfterLockout,
      notifyOnAccountLockout: policy.notifyOnAccountLockout,
      minPasswordLength: policy.minPasswordLength,
      passwordExpiryDays: policy.passwordExpiryDays,
      requireUppercase: policy.requireUppercase,
      requireLowercase: policy.requireLowercase,
      requireNumber: policy.requireNumber,
      requireSpecialChar: policy.requireSpecialChar,
      businessHoursOnly: policy.businessHoursOnly ?? false,
      allowedHoursStart: policy.allowedHoursStart ?? null,
      allowedHoursEnd: policy.allowedHoursEnd ?? null,
      allowedDays: policy.allowedDays || [1, 2, 3, 4, 5],
      timezone: policy.timezone ?? null,
    });
  }, [activeTab, settings, form]);

  const [hasChanges, setHasChanges] = useState(false);
  const originalValues = form.formState.defaultValues;

  React.useEffect(() => {
    const subscription = form.watch(() => {
      const currentValues = form.getValues();
      const changed =
        JSON.stringify(currentValues) !== JSON.stringify(originalValues);
      setHasChanges(changed);
    });
    return () => subscription.unsubscribe();
  }, [form, originalValues]);

  const onSubmit = async (data: SecurityPolicyFormData) => {
    try {
      const updateData: UpdateSecurityPolicyDto = {
        mfaRequired: data.mfaRequired,
        requireHardwareKey: data.requireHardwareKey,
        ipWhitelistEnabled: data.ipWhitelistEnabled,
        allowedIPs: data.allowedIPs,
        geoRestrictionEnabled: data.geoRestrictionEnabled,
        allowedCountries: data.allowedCountries,
        blockVPNs: data.blockVPNs,
        maxSessionDuration: minutesToMs(data.maxSessionDuration),
        idleTimeout: minutesToMs(data.idleTimeout),
        maxConcurrentSessions: data.maxConcurrentSessions,
        requireReauthForCritical: data.requireReauthForCritical,
        reauthValidityWindow: minutesToMs(data.reauthValidityWindow),
        trustedProxies: data.trustedProxies,
        vpnCheckEnabled: data.vpnCheckEnabled,
        maxFailedLoginAttempts: data.maxFailedLoginAttempts,
        accountLockDurationMinutes: data.accountLockDurationMinutes,
        autoUnlockAfterLockout: data.autoUnlockAfterLockout,
        notifyOnAccountLockout: data.notifyOnAccountLockout,
        minPasswordLength: data.minPasswordLength,
        passwordExpiryDays: data.passwordExpiryDays,
        requireUppercase: data.requireUppercase,
        requireLowercase: data.requireLowercase,
        requireNumber: data.requireNumber,
        requireSpecialChar: data.requireSpecialChar,
        businessHoursOnly: data.businessHoursOnly,
        allowedHoursStart: data.allowedHoursStart,
        allowedHoursEnd: data.allowedHoursEnd,
        allowedDays: data.allowedDays,
        timezone: data.timezone,
      };

      const mutation = activeTab === "super_admin" ? superAdminUpdateMutation : normalStaffUpdateMutation;
      await mutation.mutateAsync(updateData);
      setHasChanges(false);
      form.reset(data);
    } catch (error) {
      console.error("Failed to update security policy:", error);
    }
  };

  const handleReset = () => {
    const policy = activeTab === "super_admin" ? settings.superAdmin : settings.normalStaff;
    form.reset({
      mfaRequired: policy.mfaRequired,
      requireHardwareKey: policy.requireHardwareKey,
      ipWhitelistEnabled: policy.ipWhitelistEnabled,
      allowedIPs: policy.allowedIPs || [],
      geoRestrictionEnabled: policy.geoRestrictionEnabled,
      allowedCountries: policy.allowedCountries || [],
      blockVPNs: policy.blockVPNs,
      maxSessionDuration: msToMinutes(policy.maxSessionDuration),
      idleTimeout: msToMinutes(policy.idleTimeout),
      maxConcurrentSessions: policy.maxConcurrentSessions,
      requireReauthForCritical: policy.requireReauthForCritical,
      reauthValidityWindow: msToMinutes(policy.reauthValidityWindow),
      trustedProxies: policy.trustedProxies || [],
      vpnCheckEnabled: policy.vpnCheckEnabled,
      maxFailedLoginAttempts: policy.maxFailedLoginAttempts,
      accountLockDurationMinutes: policy.accountLockDurationMinutes,
      autoUnlockAfterLockout: policy.autoUnlockAfterLockout,
      notifyOnAccountLockout: policy.notifyOnAccountLockout,
      minPasswordLength: policy.minPasswordLength,
      passwordExpiryDays: policy.passwordExpiryDays,
      requireUppercase: policy.requireUppercase,
      requireLowercase: policy.requireLowercase,
      requireNumber: policy.requireNumber,
      requireSpecialChar: policy.requireSpecialChar,
      businessHoursOnly: policy.businessHoursOnly ?? false,
      allowedHoursStart: policy.allowedHoursStart ?? null,
      allowedHoursEnd: policy.allowedHoursEnd ?? null,
      allowedDays: policy.allowedDays || [1, 2, 3, 4, 5],
      timezone: policy.timezone ?? null,
    });
    setHasChanges(false);
    toast.info("Form reset to original values");
  };

  const handleResetPolicies = async () => {
    if (confirm("Are you sure you want to reset all security policies to default values? This action cannot be undone.")) {
      try {
        await resetMutation.mutateAsync();
        // Reload the page to get fresh data
        window.location.reload();
      } catch (error) {
        console.error("Failed to reset policies:", error);
      }
    }
  };

  const currentMutation = activeTab === "super_admin" ? superAdminUpdateMutation : normalStaffUpdateMutation;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Sticky Save Button Bar */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b pb-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetPolicies}
                disabled={resetMutation.isPending}
              >
                <AlertTriangle className="h-4 w-4 mr-2" />
                Reset to Defaults
              </Button>
            </div>
            <div className="flex items-center gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
                disabled={currentMutation.isPending || !hasChanges}
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </Button>
            <Button
              type="submit"
                disabled={currentMutation.isPending || !hasChanges}
              className="min-w-[120px]"
            >
              <Save className="h-4 w-4 mr-2" />
                {currentMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
            </div>
          </div>
        </div>

        {/* Policy Type Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "super_admin" | "normal_staff")} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="super_admin" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <span>Super Admin Policy</span>
            </TabsTrigger>
            <TabsTrigger value="normal_staff" className="flex items-center gap-2">
              <Lock className="h-4 w-4" />
              <span>Normal Staff Policy</span>
            </TabsTrigger>
          </TabsList>

          {/* Super Admin Policy Tab */}
          <TabsContent value="super_admin" className="space-y-4 mt-6">
            <PolicyFormContent form={form} disabled={superAdminUpdateMutation.isPending} />
          </TabsContent>

          {/* Normal Staff Policy Tab */}
          <TabsContent value="normal_staff" className="space-y-4 mt-6">
            <PolicyFormContent form={form} disabled={normalStaffUpdateMutation.isPending} showBusinessHours={true} />
          </TabsContent>
        </Tabs>
      </form>
    </Form>
  );
}

// Separate component for policy form content
interface PolicyFormContentProps {
  form: ReturnType<typeof useForm<SecurityPolicyFormData>>;
  disabled?: boolean;
  showBusinessHours?: boolean;
}

function PolicyFormContent({ form, disabled = false, showBusinessHours = false }: PolicyFormContentProps) {
  return (
    <div className="space-y-4">
      <Accordion type="multiple" defaultValue={["mfa", "password", "session"]} className="w-full">
        {/* MFA Settings */}
        <AccordionItem value="mfa">
          <AccordionTrigger>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <span>Multi-Factor Authentication (MFA)</span>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <Card>
              <CardContent className="pt-6 space-y-4">
                <FormField
                  control={form.control}
                  name="mfaRequired"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">MFA Required</FormLabel>
                        <FormDescription>
                          Require multi-factor authentication for all logins
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={disabled}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="requireHardwareKey"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Require Hardware Key</FormLabel>
                        <FormDescription>
                          Require hardware security keys (WebAuthn) for authentication
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={disabled}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>

        {/* IP Restrictions */}
        <AccordionItem value="ip">
          <AccordionTrigger>
            <div className="flex items-center gap-2">
              <Network className="h-4 w-4" />
              <span>IP Restrictions</span>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <Card>
              <CardContent className="pt-6 space-y-4">
                <FormField
                  control={form.control}
                  name="ipWhitelistEnabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Enable IP Whitelist</FormLabel>
                        <FormDescription>
                          Only allow logins from specified IP addresses
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={disabled}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                {form.watch("ipWhitelistEnabled") && (
                  <FormField
                    control={form.control}
                    name="allowedIPs"
                    render={({ field }) => (
                      <FormItem>
                        <ArrayInput
                          label="Allowed IP Addresses"
                          description="Enter IP addresses or CIDR ranges (e.g., 192.168.1.1 or 192.168.1.0/24)"
                          values={field.value}
                          onChange={field.onChange}
                          placeholder="192.168.1.1"
                          disabled={disabled}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>

        {/* Geographic Restrictions */}
        <AccordionItem value="geo">
          <AccordionTrigger>
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4" />
              <span>Geographic Restrictions</span>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <Card>
              <CardContent className="pt-6 space-y-4">
                <FormField
                  control={form.control}
                  name="geoRestrictionEnabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Enable Geographic Restrictions</FormLabel>
                        <FormDescription>
                          Restrict logins to specific countries
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={disabled}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                {form.watch("geoRestrictionEnabled") && (
                  <>
                    <FormField
                      control={form.control}
                      name="allowedCountries"
                      render={({ field }) => (
                        <FormItem>
                          <ArrayInput
                            label="Allowed Countries"
                            description="Enter ISO country codes (e.g., GH, US, GB)"
                            values={field.value}
                            onChange={field.onChange}
                            placeholder="GH"
                            disabled={disabled}
                          />
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="blockVPNs"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Block VPNs</FormLabel>
                            <FormDescription>
                              Block logins from known VPN and proxy services
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              disabled={disabled}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </>
                )}
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>

        {/* Session Management */}
        <AccordionItem value="session">
          <AccordionTrigger>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              <span>Session Management</span>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="maxSessionDuration"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Session Duration (minutes)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 1)}
                            disabled={disabled}
                          />
                        </FormControl>
                        <FormDescription>
                          Maximum session duration before forced re-authentication
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="idleTimeout"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Idle Timeout (minutes)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 1)}
                            disabled={disabled}
                          />
                        </FormControl>
                        <FormDescription>
                          Time of inactivity before session expires
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="maxConcurrentSessions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Concurrent Sessions</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 1)}
                            disabled={disabled}
                          />
                        </FormControl>
                        <FormDescription>
                          Maximum number of simultaneous active sessions
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <Separator />
                  <FormField
                    control={form.control}
                  name="requireReauthForCritical"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Require Re-authentication for Critical Actions</FormLabel>
                        <FormDescription>
                          Force re-authentication before performing sensitive operations
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={disabled}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                {form.watch("requireReauthForCritical") && (
                  <FormField
                    control={form.control}
                    name="reauthValidityWindow"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Re-authentication Validity Window (minutes)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 1)}
                            disabled={disabled}
                          />
                        </FormControl>
                        <FormDescription>
                          How long re-authentication remains valid for critical actions
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>

        {/* Proxies & VPN */}
        <AccordionItem value="proxy">
          <AccordionTrigger>
            <div className="flex items-center gap-2">
              <Network className="h-4 w-4" />
              <span>Proxies & VPN</span>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <Card>
              <CardContent className="pt-6 space-y-4">
                  <FormField
                    control={form.control}
                  name="vpnCheckEnabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Enable VPN Detection</FormLabel>
                        <FormDescription>
                          Detect and log logins from VPN services
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={disabled}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="trustedProxies"
                  render={({ field }) => (
                    <FormItem>
                      <ArrayInput
                        label="Trusted Proxy IPs"
                        description="IP addresses of trusted proxies or load balancers (e.g., 127.0.0.1)"
                        values={field.value}
                        onChange={field.onChange}
                        placeholder="127.0.0.1"
                        disabled={disabled}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>

        {/* Password Policies */}
        <AccordionItem value="password">
          <AccordionTrigger>
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4" />
              <span>Password Policies</span>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <Card>
              <CardHeader>
                <CardTitle>Password Requirements</CardTitle>
                <CardDescription>
                  Configure password complexity and expiration policies
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="minPasswordLength"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Minimum Length</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={6}
                            max={32}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 6)}
                            disabled={disabled}
                          />
                        </FormControl>
                        <FormDescription>
                          Minimum password length (6-32 characters)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="passwordExpiryDays"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password Expiry (days)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)}
                            disabled={disabled}
                          />
                        </FormControl>
                        <FormDescription>
                          Days until password expires (0 = no expiry)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <Separator />
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="requireUppercase"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Require Uppercase</FormLabel>
                          <FormDescription>
                            Passwords must contain at least one uppercase letter
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            disabled={disabled}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="requireLowercase"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Require Lowercase</FormLabel>
                          <FormDescription>
                            Passwords must contain at least one lowercase letter
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            disabled={disabled}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="requireNumber"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Require Number</FormLabel>
                          <FormDescription>
                            Passwords must contain at least one number
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            disabled={disabled}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="requireSpecialChar"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Require Special Character</FormLabel>
                          <FormDescription>
                            Passwords must contain at least one special character (!@#$%^&*)
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            disabled={disabled}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>

        {/* Account Lockout */}
        <AccordionItem value="lockout">
          <AccordionTrigger>
            <div className="flex items-center gap-2">
              <UserX className="h-4 w-4" />
              <span>Account Lockout</span>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                    name="maxFailedLoginAttempts"
                  render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Failed Attempts</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={10}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 1)}
                            disabled={disabled}
                          />
                        </FormControl>
                        <FormDescription>
                          Number of failed login attempts before lockout
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="accountLockDurationMinutes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Lockout Duration (minutes)</FormLabel>
                      <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={1440}
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 1)}
                            disabled={disabled}
                        />
                      </FormControl>
                        <FormDescription>
                          How long accounts remain locked (max 24 hours)
                        </FormDescription>
                        <FormMessage />
                    </FormItem>
                  )}
                />
                </div>
                <Separator />
                <FormField
                  control={form.control}
                  name="autoUnlockAfterLockout"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Auto Unlock After Lockout</FormLabel>
                        <FormDescription>
                          Automatically unlock accounts after lockout duration expires
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={disabled}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="notifyOnAccountLockout"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Notify on Account Lockout</FormLabel>
                        <FormDescription>
                          Send notifications to security team when accounts are locked
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={disabled}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>

        {/* Business Hours (Normal Staff only) */}
        {showBusinessHours && (
          <AccordionItem value="business-hours">
            <AccordionTrigger>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                <span>Business Hours</span>
              </div>
            </AccordionTrigger>
            <AccordionContent>
            <Card>
                <CardContent className="pt-6 space-y-4">
                <FormField
                  control={form.control}
                    name="businessHoursOnly"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                          <FormLabel className="text-base">Restrict to Business Hours</FormLabel>
                        <FormDescription>
                            Only allow logins during specified business hours
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                            disabled={disabled}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                  {form.watch("businessHoursOnly") && (
                    <>
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                          name="allowedHoursStart"
                    render={({ field }) => (
                      <FormItem>
                              <FormLabel>Start Hour (24-hour format)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                                  min={0}
                                  max={23}
                            {...field}
                                  value={field.value ?? ""}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    field.onChange(value === "" ? null : parseInt(value, 10));
                                  }}
                                  disabled={disabled}
                          />
                        </FormControl>
                        <FormDescription>
                                Hour when logins are allowed to start (0-23)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                          name="allowedHoursEnd"
                    render={({ field }) => (
                      <FormItem>
                              <FormLabel>End Hour (24-hour format)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                                  min={0}
                                  max={23}
                            {...field}
                                  value={field.value ?? ""}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    field.onChange(value === "" ? null : parseInt(value, 10));
                                  }}
                                  disabled={disabled}
                          />
                        </FormControl>
                        <FormDescription>
                                Hour when logins are no longer allowed (0-23)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                  <FormField
                    control={form.control}
                        name="allowedDays"
                    render={({ field }) => (
                          <FormItem>
                            <FormLabel>Allowed Days</FormLabel>
                            <FormDescription className="mb-2">
                              Select days of the week when logins are allowed (1=Monday, 7=Sunday)
                          </FormDescription>
                            <div className="flex flex-wrap gap-2">
                              {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                                const dayNames = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
                                return (
                                  <div key={day} className="flex items-center space-x-2">
                                    <Checkbox
                                      id={`day-${day}`}
                                      checked={field.value?.includes(day)}
                                      onCheckedChange={(checked) => {
                                        const current = field.value || [];
                                        if (checked) {
                                          field.onChange([...current, day].sort());
                                        } else {
                                          field.onChange(current.filter((d) => d !== day));
                                        }
                                      }}
                                      disabled={disabled}
                                    />
                                    <label
                                      htmlFor={`day-${day}`}
                                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                    >
                                      {dayNames[day]}
                                    </label>
                                  </div>
                                );
                              })}
                            </div>
                            <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                        name="timezone"
                    render={({ field }) => (
                          <FormItem>
                            <FormLabel>Timezone</FormLabel>
                        <FormControl>
                              <Input
                                {...field}
                                value={field.value ?? ""}
                                placeholder="Africa/Accra"
                                disabled={disabled}
                          />
                        </FormControl>
                            <FormDescription>
                              Timezone for business hours (e.g., Africa/Accra)
                            </FormDescription>
                            <FormMessage />
                      </FormItem>
                    )}
                  />
                    </>
                  )}
              </CardContent>
            </Card>
            </AccordionContent>
          </AccordionItem>
        )}
      </Accordion>
                </div>
  );
}
