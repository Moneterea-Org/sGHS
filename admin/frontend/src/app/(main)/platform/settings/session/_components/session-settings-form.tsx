"use client";

import React, { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  SessionSettings,
  UpdateSessionSettingsDto,
} from "@/types/settings/session";
import { useUpdateSessionSettings } from "@/hooks/settings/use-session-settings";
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
import { Save, RotateCcw, Shield, Users, Clock, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

// Common country codes
const COUNTRY_CODES = [
  { code: "GH", name: "Ghana" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "NG", name: "Nigeria" },
  { code: "KE", name: "Kenya" },
  { code: "ZA", name: "South Africa" },
  { code: "EG", name: "Egypt" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "IT", name: "Italy" },
  { code: "ES", name: "Spain" },
  { code: "NL", name: "Netherlands" },
  { code: "BE", name: "Belgium" },
  { code: "CH", name: "Switzerland" },
  { code: "AT", name: "Austria" },
  { code: "SE", name: "Sweden" },
  { code: "NO", name: "Norway" },
  { code: "DK", name: "Denmark" },
];

// Common timezones
const TIMEZONES = [
  { value: "Africa/Accra", label: "Africa/Accra (GMT)" },
  { value: "Africa/Lagos", label: "Africa/Lagos (WAT)" },
  { value: "Africa/Nairobi", label: "Africa/Nairobi (EAT)" },
  { value: "America/New_York", label: "America/New_York (EST)" },
  { value: "America/Los_Angeles", label: "America/Los_Angeles (PST)" },
  { value: "Europe/London", label: "Europe/London (GMT)" },
  { value: "Europe/Paris", label: "Europe/Paris (CET)" },
  { value: "Asia/Dubai", label: "Asia/Dubai (GST)" },
  { value: "Asia/Singapore", label: "Asia/Singapore (SGT)" },
  { value: "Australia/Sydney", label: "Australia/Sydney (AEDT)" },
];

const DAYS_OF_WEEK = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 7, label: "Sunday" },
];

// Zod schema for validation
const sessionSettingsSchema = z.object({
  superAdmin: z.object({
    mfa: z.object({
      mfaRequired: z.boolean(),
      requireHardwareKey: z.boolean(),
    }),
    ipRestrictions: z.object({
      ipWhitelistEnabled: z.boolean(),
      allowedIPs: z.array(
        z.string().refine(
          (val) => {
            if (val.trim() === "") return true;
            const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
            if (!ipRegex.test(val.trim())) return false;
            const parts = val.trim().split(".");
            return parts.every((part) => {
              const num = parseInt(part, 10);
              return num >= 0 && num <= 255;
            });
          },
          { message: "Must be a valid IP address" }
        )
      ),
    }),
    geographicRestrictions: z.object({
      geoRestrictionEnabled: z.boolean(),
      allowedCountries: z.array(
        z.string().refine(
          (val) => val.trim() === "" || val.trim().length === 2,
          { message: "Must be a 2-letter country code" }
        )
      ),
      blockVPNs: z.boolean(),
      vpnCheckEnabled: z.boolean(),
    }),
    sessionManagement: z.object({
      maxSessionDuration: z.number().min(1).max(1440), // Max 24 hours
      idleTimeout: z.number().min(1).max(1440),
      maxConcurrentSessions: z.number().min(1).max(10),
    }),
    securityFeatures: z.object({
      requireReauthForCritical: z.boolean(),
      reauthValidityWindow: z.number().min(1).max(60),
      trustedProxies: z.array(
        z.string().refine(
          (val) => {
            if (val.trim() === "") return true;
            const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
            if (!ipRegex.test(val.trim())) return false;
            const parts = val.trim().split(".");
            return parts.every((part) => {
              const num = parseInt(part, 10);
              return num >= 0 && num <= 255;
            });
          },
          { message: "Must be a valid IP address" }
        )
      ),
    }),
  }),
  staff: z.object({
    businessHoursOnly: z.boolean(),
    allowedHours: z.object({
      start: z.number().min(0).max(23),
      end: z.number().min(0).max(23),
    }),
    allowedDays: z.array(z.number().min(1).max(7)),
    timezone: z.string().min(1),
    mfaRequired: z.boolean(),
  }),
  sessionPolicies: z.object({
    regularStaff: z.object({
      accessTokenExpiry: z.string().min(1),
      refreshTokenExpiry: z.string().min(1),
      maxSessionDuration: z.number().min(1).max(1440),
      idleTimeout: z.number().min(1).max(1440),
      maxConcurrentSessions: z.number().min(1).max(10),
    }),
    superAdmin: z.object({
      accessTokenExpiry: z.string().min(1),
      refreshTokenExpiry: z.string().min(1),
      maxSessionDuration: z.number().min(1).max(1440),
      idleTimeout: z.number().min(1).max(1440),
      maxConcurrentSessions: z.number().min(1).max(10),
    }),
  }),
});

type SessionSettingsFormData = z.infer<typeof sessionSettingsSchema>;

interface SessionSettingsFormProps {
  settings: SessionSettings;
}

export function SessionSettingsForm({ settings }: SessionSettingsFormProps) {
  const updateMutation = useUpdateSessionSettings();
  const [hasChanges, setHasChanges] = useState(false);

  const form = useForm<SessionSettingsFormData>({
    resolver: zodResolver(sessionSettingsSchema),
    defaultValues: {
      superAdmin: {
        mfa: settings.superAdmin.mfa,
        ipRestrictions: settings.superAdmin.ipRestrictions,
        geographicRestrictions: settings.superAdmin.geographicRestrictions,
        sessionManagement: settings.superAdmin.sessionManagement,
        securityFeatures: settings.superAdmin.securityFeatures,
      },
      staff: {
        businessHoursOnly: settings.staff.businessHoursOnly,
        allowedHours: settings.staff.allowedHours,
        allowedDays: settings.staff.allowedDays,
        timezone: settings.staff.timezone,
        mfaRequired: settings.staff.mfaRequired,
      },
      sessionPolicies: {
        regularStaff: settings.sessionPolicies.regularStaff,
        superAdmin: settings.sessionPolicies.superAdmin,
      },
    },
  });

  const {
    fields: allowedIPsFields,
    append: appendAllowedIP,
    remove: removeAllowedIP,
  } = useFieldArray<SessionSettingsFormData>({
    control: form.control,
    // @ts-ignore - useFieldArray has type issues with nested paths
    name: "superAdmin.ipRestrictions.allowedIPs",
  });

  const {
    fields: allowedCountriesFields,
    append: appendAllowedCountry,
    remove: removeAllowedCountry,
  } = useFieldArray<SessionSettingsFormData>({
    control: form.control,
    // @ts-ignore - useFieldArray has type issues with nested paths
    name: "superAdmin.geographicRestrictions.allowedCountries",
  });

  const {
    fields: trustedProxiesFields,
    append: appendTrustedProxy,
    remove: removeTrustedProxy,
  } = useFieldArray<SessionSettingsFormData>({
    control: form.control,
    // @ts-ignore - useFieldArray has type issues with nested paths
    name: "superAdmin.securityFeatures.trustedProxies",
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

  const onSubmit = async (data: SessionSettingsFormData) => {
    try {
      // Filter out empty strings from arrays
      const updateData: UpdateSessionSettingsDto = {
        superAdmin: {
          ...data.superAdmin,
          ipRestrictions: {
            ...data.superAdmin.ipRestrictions,
            allowedIPs: data.superAdmin.ipRestrictions.allowedIPs.filter(
              (ip) => ip.trim() !== ""
            ),
          },
          geographicRestrictions: {
            ...data.superAdmin.geographicRestrictions,
            allowedCountries:
              data.superAdmin.geographicRestrictions.allowedCountries.filter(
                (country) => country.trim() !== ""
              ),
          },
          securityFeatures: {
            ...data.superAdmin.securityFeatures,
            trustedProxies: data.superAdmin.securityFeatures.trustedProxies.filter(
              (proxy) => proxy.trim() !== ""
            ),
          },
        },
        staff: data.staff,
        sessionPolicies: data.sessionPolicies,
      };

      await updateMutation.mutateAsync(updateData);
      setHasChanges(false);
      form.reset(data); // Update default values
    } catch (error) {
      console.error("Failed to update Session & Access Control settings:", error);
      toast.error("Failed to save settings", {
        description: error instanceof Error ? error.message : "Please check the form for errors.",
      });
    }
  };

  const handleReset = () => {
    form.reset();
    setHasChanges(false);
    toast.info("Form reset to original values");
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit, (errors) => {
          console.error("Form validation errors:", errors);
          toast.error("Please fix form errors before saving", {
            description: "Check all fields for validation errors.",
          });
        })}
        className="space-y-6"
      >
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
        <Tabs defaultValue="super-admin" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="super-admin" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">Super Admin</span>
            </TabsTrigger>
            <TabsTrigger value="staff" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Staff</span>
            </TabsTrigger>
            <TabsTrigger value="sessions" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              <span className="hidden sm:inline">Sessions</span>
            </TabsTrigger>
          </TabsList>

          {/* Super Admin Security Policy Tab */}
          <TabsContent value="super-admin" className="space-y-4 mt-6">
            {/* MFA Requirements */}
            <Card>
              <CardHeader>
                <CardTitle>MFA Requirements</CardTitle>
                <CardDescription>
                  Configure multi-factor authentication requirements for Super
                  Admin accounts.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="superAdmin.mfa.mfaRequired"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Require MFA for Super Admin
                        </FormLabel>
                        <FormDescription>
                          Super administrators must enable MFA to access their
                          accounts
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
                  name="superAdmin.mfa.requireHardwareKey"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Require Hardware Key
                        </FormLabel>
                        <FormDescription>
                          Require hardware security keys (YubiKey) for
                          authentication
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

            {/* IP Restrictions */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>IP Restrictions</CardTitle>
                    <CardDescription>
                      Configure IP whitelisting for Super Admin access.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => appendAllowedIP("" as any)}
                    disabled={updateMutation.isPending}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add IP
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="superAdmin.ipRestrictions.ipWhitelistEnabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Enable IP Whitelist
                        </FormLabel>
                        <FormDescription>
                          Restrict Super Admin access to specific IP addresses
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
                {form.watch("superAdmin.ipRestrictions.ipWhitelistEnabled") && (
                  <div className="space-y-2">
                    <FormLabel>Allowed IP Addresses</FormLabel>
                    {allowedIPsFields.map((field, index) => (
                      <div key={field.id} className="flex items-center gap-2">
                        <FormField
                          control={form.control}
                          name={`superAdmin.ipRestrictions.allowedIPs.${index}`}
                          render={({ field }) => (
                            <FormItem className="flex-1">
                              <FormControl>
                                <Input
                                  placeholder="127.0.0.1"
                                  {...field}
                                  disabled={updateMutation.isPending}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeAllowedIP(index)}
                          disabled={updateMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Geographic Restrictions */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Geographic Restrictions</CardTitle>
                    <CardDescription>
                      Configure country-based access restrictions and VPN
                      blocking.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => appendAllowedCountry("" as any)}
                    disabled={updateMutation.isPending}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Country
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="superAdmin.geographicRestrictions.geoRestrictionEnabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Enable Geographic Restrictions
                        </FormLabel>
                        <FormDescription>
                          Restrict Super Admin access to specific countries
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
                {form.watch(
                  "superAdmin.geographicRestrictions.geoRestrictionEnabled"
                ) && (
                  <div className="space-y-2">
                    <FormLabel>Allowed Countries</FormLabel>
                    {allowedCountriesFields.map((field, index) => (
                      <div key={field.id} className="flex items-center gap-2">
                        <FormField
                          control={form.control}
                          name={`superAdmin.geographicRestrictions.allowedCountries.${index}`}
                          render={({ field }) => (
                            <FormItem className="flex-1">
                              <Select
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                disabled={updateMutation.isPending}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select country" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {COUNTRY_CODES.map((country) => (
                                    <SelectItem
                                      key={country.code}
                                      value={country.code}
                                    >
                                      {country.name} ({country.code})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeAllowedCountry(index)}
                          disabled={updateMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                <FormField
                  control={form.control}
                  name="superAdmin.geographicRestrictions.blockVPNs"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Block VPNs</FormLabel>
                        <FormDescription>
                          Block access from VPN connections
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
                  name="superAdmin.geographicRestrictions.vpnCheckEnabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Enable VPN Detection
                        </FormLabel>
                        <FormDescription>
                          Detect and flag VPN connections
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

            {/* Session Management */}
            <Card>
              <CardHeader>
                <CardTitle>Session Management</CardTitle>
                <CardDescription>
                  Configure session duration and timeout settings for Super Admin
                  accounts.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <FormField
                    control={form.control}
                    name="superAdmin.sessionManagement.maxSessionDuration"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Session Duration (minutes)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={1440}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>Maximum session duration</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="superAdmin.sessionManagement.idleTimeout"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Idle Timeout (minutes)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={1440}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Time before automatic logout on inactivity
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="superAdmin.sessionManagement.maxConcurrentSessions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Concurrent Sessions</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={10}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Maximum number of simultaneous sessions
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Security Features */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Security Features</CardTitle>
                    <CardDescription>
                      Configure additional security features for Super Admin
                      accounts.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => appendTrustedProxy("" as any)}
                    disabled={updateMutation.isPending}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Proxy
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="superAdmin.securityFeatures.requireReauthForCritical"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Require Re-auth for Critical Actions
                        </FormLabel>
                        <FormDescription>
                          Require re-authentication before performing critical
                          operations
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
                  name="superAdmin.securityFeatures.reauthValidityWindow"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Re-auth Validity Window (minutes)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          max={60}
                          {...field}
                          onChange={(e) =>
                            field.onChange(parseInt(e.target.value, 10))
                          }
                          disabled={updateMutation.isPending}
                        />
                      </FormControl>
                      <FormDescription>
                        How long re-authentication remains valid
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="space-y-2">
                  <FormLabel>Trusted Proxy IPs</FormLabel>
                  {trustedProxiesFields.map((field, index) => (
                    <div key={field.id} className="flex items-center gap-2">
                      <FormField
                        control={form.control}
                        name={`superAdmin.securityFeatures.trustedProxies.${index}`}
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormControl>
                              <Input
                                placeholder="127.0.0.1"
                                {...field}
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeTrustedProxy(index)}
                        disabled={updateMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Staff Security Policy Tab */}
          <TabsContent value="staff" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Staff Security Policy</CardTitle>
                <CardDescription>
                  Configure security policies for regular staff accounts.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="staff.businessHoursOnly"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Restrict to Business Hours
                        </FormLabel>
                        <FormDescription>
                          Restrict staff access to business hours only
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
                {form.watch("staff.businessHoursOnly") && (
                  <>
                    <div className="grid gap-4 md:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="staff.allowedHours.start"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Start Hour</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={0}
                                max={23}
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value, 10))
                                }
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>Hour (0-23)</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="staff.allowedHours.end"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End Hour</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={0}
                                max={23}
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value, 10))
                                }
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>Hour (0-23)</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="staff.timezone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Timezone</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            disabled={updateMutation.isPending}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select timezone" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {TIMEZONES.map((tz) => (
                                <SelectItem key={tz.value} value={tz.value}>
                                  {tz.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Timezone for business hours calculation
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="space-y-2">
                      <FormLabel>Allowed Days</FormLabel>
                      <div className="flex flex-wrap gap-2">
                        {DAYS_OF_WEEK.map((day) => {
                          const isSelected = form
                            .watch("staff.allowedDays")
                            .includes(day.value);
                          return (
                            <Button
                              key={day.value}
                              type="button"
                              variant={isSelected ? "default" : "outline"}
                              size="sm"
                              onClick={() => {
                                const currentDays = form.getValues(
                                  "staff.allowedDays"
                                );
                                if (isSelected) {
                                  form.setValue(
                                    "staff.allowedDays",
                                    currentDays.filter((d) => d !== day.value)
                                  );
                                } else {
                                  form.setValue(
                                    "staff.allowedDays",
                                    [...currentDays, day.value].sort()
                                  );
                                }
                              }}
                              disabled={updateMutation.isPending}
                            >
                              {day.label}
                            </Button>
                          );
                        })}
                      </div>
                      <FormDescription>
                        Select which days of the week staff can access the
                        system
                      </FormDescription>
                    </div>
                  </>
                )}
                <Separator />
                <FormField
                  control={form.control}
                  name="staff.mfaRequired"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Require MFA for Staff
                        </FormLabel>
                        <FormDescription>
                          All staff members must enable MFA to access their
                          accounts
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

          {/* Session Policies Tab */}
          <TabsContent value="sessions" className="space-y-4 mt-6">
            {/* Regular Staff Sessions */}
            <Card>
              <CardHeader>
                <CardTitle>Regular Staff Sessions</CardTitle>
                <CardDescription>
                  Configure session policies for regular staff accounts.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="sessionPolicies.regularStaff.accessTokenExpiry"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Access Token Expiry</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="15m"
                            {...field}
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Format: 15m, 30m, 1h, etc.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="sessionPolicies.regularStaff.refreshTokenExpiry"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Refresh Token Expiry</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="7d"
                            {...field}
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Format: 1d, 7d, 30d, etc.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  <FormField
                    control={form.control}
                    name="sessionPolicies.regularStaff.maxSessionDuration"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Session Duration (minutes)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={1440}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="sessionPolicies.regularStaff.idleTimeout"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Idle Timeout (minutes)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={1440}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="sessionPolicies.regularStaff.maxConcurrentSessions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Concurrent Sessions</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={10}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Super Admin Sessions */}
            <Card>
              <CardHeader>
                <CardTitle>Super Admin Sessions</CardTitle>
                <CardDescription>
                  Configure session policies for Super Admin accounts.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="sessionPolicies.superAdmin.accessTokenExpiry"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Access Token Expiry</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="30m"
                            {...field}
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Format: 15m, 30m, 1h, etc.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="sessionPolicies.superAdmin.refreshTokenExpiry"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Refresh Token Expiry</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="1d"
                            {...field}
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Format: 1d, 7d, 30d, etc.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  <FormField
                    control={form.control}
                    name="sessionPolicies.superAdmin.maxSessionDuration"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Session Duration (minutes)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={1440}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="sessionPolicies.superAdmin.idleTimeout"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Idle Timeout (minutes)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={1440}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="sessionPolicies.superAdmin.maxConcurrentSessions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Concurrent Sessions</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={10}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </form>
    </Form>
  );
}

