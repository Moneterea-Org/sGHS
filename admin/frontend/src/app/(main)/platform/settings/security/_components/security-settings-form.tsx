"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SecuritySettings, UpdateSecuritySettingsDto } from "@/types/settings/security";
import { useUpdateSecuritySettings } from "@/hooks/settings/use-security-settings";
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
import { Save, RotateCcw, Key, Lock, Shield, Network, UserX, Fingerprint } from "lucide-react";
import { toast } from "sonner";

// Zod schema for validation
const securitySettingsSchema = z.object({
  jwt: z.object({
    accessExpiry: z.string().min(1, "Access expiry is required"),
    refreshExpiry: z.string().min(1, "Refresh expiry is required"),
  }),
  password: z.object({
    maxFailedAttempts: z.number().min(1).max(10),
    lockoutDuration: z.number().min(1).max(1440), // Max 24 hours
    minLength: z.number().min(6).max(32),
    requireUppercase: z.boolean(),
    requireLowercase: z.boolean(),
    requireNumbers: z.boolean(),
    requireSpecialChars: z.boolean(),
    expiryDays: z.number().min(0).max(365).nullable(),
  }),
  mfa: z.object({
    requiredForSuperAdmin: z.boolean(),
    requiredForStaff: z.boolean(),
    requireHardwareKey: z.boolean(),
  }),
  ipValidation: z.object({
    enabled: z.boolean(),
  }),
  accountLockout: z.object({
    maxFailedAttempts: z.number().min(1).max(10),
    lockoutDuration: z.number().min(1).max(1440),
    autoUnlock: z.boolean(),
    notifySecurityTeam: z.boolean(),
  }),
});

type SecuritySettingsFormData = z.infer<typeof securitySettingsSchema>;

interface SecuritySettingsFormProps {
  settings: SecuritySettings;
}

export function SecuritySettingsForm({ settings }: SecuritySettingsFormProps) {
  const updateMutation = useUpdateSecuritySettings();
  const [hasChanges, setHasChanges] = useState(false);

  const form = useForm<SecuritySettingsFormData>({
    resolver: zodResolver(securitySettingsSchema),
    defaultValues: {
      jwt: {
        accessExpiry: settings.jwt.accessExpiry,
        refreshExpiry: settings.jwt.refreshExpiry,
      },
      password: {
        maxFailedAttempts: settings.password.maxFailedAttempts,
        lockoutDuration: settings.password.lockoutDuration,
        minLength: settings.password.minLength,
        requireUppercase: settings.password.requireUppercase,
        requireLowercase: settings.password.requireLowercase,
        requireNumbers: settings.password.requireNumbers,
        requireSpecialChars: settings.password.requireSpecialChars,
        expiryDays: settings.password.expiryDays,
      },
      mfa: {
        requiredForSuperAdmin: settings.mfa.requiredForSuperAdmin,
        requiredForStaff: settings.mfa.requiredForStaff,
        requireHardwareKey: settings.mfa.requireHardwareKey,
      },
      ipValidation: {
        enabled: settings.ipValidation.enabled,
      },
      accountLockout: {
        maxFailedAttempts: settings.accountLockout.maxFailedAttempts,
        lockoutDuration: settings.accountLockout.lockoutDuration,
        autoUnlock: settings.accountLockout.autoUnlock,
        notifySecurityTeam: settings.accountLockout.notifySecurityTeam,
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

  const onSubmit = async (data: SecuritySettingsFormData) => {
    try {
      const updateData: UpdateSecuritySettingsDto = {
        jwt: data.jwt,
        password: data.password,
        mfa: data.mfa,
        ipValidation: data.ipValidation,
        accountLockout: data.accountLockout,
      };

      await updateMutation.mutateAsync(updateData);
      setHasChanges(false);
      form.reset(data); // Update default values
    } catch (error) {
      console.error("Failed to update security settings:", error);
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
        <Tabs defaultValue="jwt" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="jwt" className="flex items-center gap-2">
              <Key className="h-4 w-4" />
              <span className="hidden sm:inline">JWT</span>
            </TabsTrigger>
            <TabsTrigger value="password" className="flex items-center gap-2">
              <Lock className="h-4 w-4" />
              <span className="hidden sm:inline">Password</span>
            </TabsTrigger>
            <TabsTrigger value="mfa" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">MFA</span>
            </TabsTrigger>
            <TabsTrigger value="ip" className="flex items-center gap-2">
              <Network className="h-4 w-4" />
              <span className="hidden sm:inline">IP Validation</span>
            </TabsTrigger>
            <TabsTrigger value="lockout" className="flex items-center gap-2">
              <UserX className="h-4 w-4" />
              <span className="hidden sm:inline">Lockout</span>
            </TabsTrigger>
            <TabsTrigger value="api" className="flex items-center gap-2">
              <Fingerprint className="h-4 w-4" />
              <span className="hidden sm:inline">API Keys</span>
            </TabsTrigger>
          </TabsList>

          {/* JWT Configuration Tab */}
          <TabsContent value="jwt" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>JWT Configuration</CardTitle>
                <CardDescription>
                  Configure JWT token expiration settings. Changes may require
                  application restart.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="jwt.accessExpiry"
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
                    name="jwt.refreshExpiry"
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
                <div className="rounded-md bg-muted p-3">
                  <p className="text-sm text-muted-foreground">
                    <strong>JWT Secret:</strong> {settings.jwt.secret}
                    <br />
                    <span className="text-xs">
                      Secret keys are managed server-side and cannot be changed here.
                    </span>
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Password Policies Tab */}
          <TabsContent value="password" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Password Policies</CardTitle>
                <CardDescription>
                  Configure password complexity requirements and lockout policies.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="password.maxFailedAttempts"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Failed Attempts</FormLabel>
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
                          Number of failed login attempts before lockout
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="password.lockoutDuration"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Lockout Duration (minutes)</FormLabel>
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
                          How long accounts remain locked (max 24 hours)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="password.minLength"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Minimum Length</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={6}
                            max={32}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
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
                    name="password.expiryDays"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password Expiry (days)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={365}
                            {...field}
                            onChange={(e) => {
                              const value = e.target.value;
                              field.onChange(
                                value === "" ? null : parseInt(value, 10)
                              );
                            }}
                            value={field.value ?? ""}
                            placeholder="No expiry"
                            disabled={updateMutation.isPending}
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
                    name="password.requireUppercase"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Require Uppercase
                          </FormLabel>
                          <FormDescription>
                            Passwords must contain at least one uppercase letter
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
                    name="password.requireLowercase"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Require Lowercase
                          </FormLabel>
                          <FormDescription>
                            Passwords must contain at least one lowercase letter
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
                    name="password.requireNumbers"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Require Numbers</FormLabel>
                          <FormDescription>
                            Passwords must contain at least one number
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
                    name="password.requireSpecialChars"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Require Special Characters
                          </FormLabel>
                          <FormDescription>
                            Passwords must contain at least one special character
                            (!@#$%^&*)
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
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* MFA Configuration Tab */}
          <TabsContent value="mfa" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Multi-Factor Authentication (MFA)</CardTitle>
                <CardDescription>
                  Configure MFA requirements for different user roles.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="mfa.requiredForSuperAdmin"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Required for Super Admin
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
                  name="mfa.requiredForStaff"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Required for Staff</FormLabel>
                        <FormDescription>
                          All staff members must enable MFA to access their accounts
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
                  name="mfa.requireHardwareKey"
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
                <div className="rounded-md bg-muted p-3">
                  <p className="text-sm text-muted-foreground">
                    <strong>MFA Encryption Key:</strong> {settings.mfa.encryptionKey}
                    <br />
                    <strong>Backup Code Pepper:</strong>{" "}
                    {settings.mfa.backupCodePepper}
                    <br />
                    <span className="text-xs">
                      Encryption keys are managed server-side and cannot be changed
                      here.
                    </span>
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* IP Validation Tab */}
          <TabsContent value="ip" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>IP Validation</CardTitle>
                <CardDescription>
                  Enable IP address validation for session security.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FormField
                  control={form.control}
                  name="ipValidation.enabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Enable IP Validation</FormLabel>
                        <FormDescription>
                          Validate IP addresses for session security. Sessions from
                          different IPs will be invalidated.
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

          {/* Account Lockout Tab */}
          <TabsContent value="lockout" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Account Lockout Policy</CardTitle>
                <CardDescription>
                  Configure automatic account lockout settings.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="accountLockout.maxFailedAttempts"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Failed Attempts</FormLabel>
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
                          Failed login attempts before lockout
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="accountLockout.lockoutDuration"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Lockout Duration (minutes)</FormLabel>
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
                          Duration of account lockout (max 24 hours)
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
                    name="accountLockout.autoUnlock"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Auto Unlock</FormLabel>
                          <FormDescription>
                            Automatically unlock accounts after lockout duration
                            expires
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
                    name="accountLockout.notifySecurityTeam"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Notify Security Team
                          </FormLabel>
                          <FormDescription>
                            Send notifications to security team when accounts are
                            locked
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
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* API Key Encryption Tab */}
          <TabsContent value="api" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>API Key Encryption</CardTitle>
                <CardDescription>
                  API key encryption settings (read-only).
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-md bg-muted p-3">
                  <p className="text-sm text-muted-foreground">
                    <strong>Encryption Key:</strong> {settings.apiKey.encryptionKey}
                    <br />
                    <span className="text-xs">
                      Encryption keys are managed server-side and cannot be changed
                      here. Changes require application restart.
                    </span>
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
