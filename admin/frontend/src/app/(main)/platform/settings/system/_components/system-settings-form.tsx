"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  SystemSettings,
  UpdateSystemSettingsDto,
} from "@/types/settings/system";
import { useUpdateSystemSettings } from "@/hooks/settings/use-system-settings";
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
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Save,
  RotateCcw,
  FileText,
  Trash2,
  Activity,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { Separator } from "@/components/ui/separator";

// Zod schema for validation
const auditLoggingConfigSchema = z.object({
  enabled: z.boolean(),
  environment: z.string().min(1),
  region: z.string().min(1),
  deploymentId: z.string().min(1),
  retentionDays: z.number().min(1).max(3650), // 1 day to 10 years
  logLevel: z.enum(["debug", "info", "warn", "error"]),
  includeRequestPayload: z.boolean(),
  includeResponsePayload: z.boolean(),
});

const cleanupJobConfigSchema = z.object({
  enabled: z.boolean(),
  schedule: z.string().min(1), // Cron expression
  retentionDays: z.number().min(1).max(3650),
  dryRun: z.boolean(),
});

const systemSettingsSchema = z.object({
  auditLogging: auditLoggingConfigSchema,
  cleanupJobs: z.object({
    auditLogs: cleanupJobConfigSchema,
    expiredSessions: cleanupJobConfigSchema,
    oldNotifications: cleanupJobConfigSchema,
    temporaryFiles: cleanupJobConfigSchema,
  }),
  healthCheck: z.object({
    enabled: z.boolean(),
    interval: z.number().min(1).max(1440), // 1 minute to 24 hours
    timeout: z.number().min(1).max(300), // 1 second to 5 minutes
    endpoints: z.object({
      database: z.boolean(),
      redis: z.boolean(),
      externalApis: z.boolean(),
    }),
    alertOnFailure: z.boolean(),
    alertEmail: z.string().email().nullable(),
  }),
});

type SystemSettingsFormData = z.infer<typeof systemSettingsSchema>;

interface SystemSettingsFormProps {
  settings: SystemSettings;
}

export function SystemSettingsForm({
  settings,
}: SystemSettingsFormProps) {
  const updateMutation = useUpdateSystemSettings();
  const [hasChanges, setHasChanges] = useState(false);

  const form = useForm<SystemSettingsFormData>({
    resolver: zodResolver(systemSettingsSchema),
    defaultValues: {
      auditLogging: settings.auditLogging,
      cleanupJobs: settings.cleanupJobs,
      healthCheck: settings.healthCheck,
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

  const onSubmit = async (data: SystemSettingsFormData) => {
    try {
      const updateData: UpdateSystemSettingsDto = {
        auditLogging: data.auditLogging,
        cleanupJobs: data.cleanupJobs,
        healthCheck: data.healthCheck,
      };

      await updateMutation.mutateAsync(updateData);
      setHasChanges(false);
      form.reset(data); // Update default values
    } catch (error) {
      console.error("Failed to update System & Maintenance settings:", error);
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
        <Tabs defaultValue="audit" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="audit" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Audit Logging</span>
            </TabsTrigger>
            <TabsTrigger value="cleanup" className="flex items-center gap-2">
              <Trash2 className="h-4 w-4" />
              <span className="hidden sm:inline">Cleanup Jobs</span>
            </TabsTrigger>
            <TabsTrigger value="health" className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              <span className="hidden sm:inline">Health Checks</span>
            </TabsTrigger>
          </TabsList>

          {/* Audit Logging Tab */}
          <TabsContent value="audit" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Audit Logging Configuration</CardTitle>
                <CardDescription>
                  Configure audit logging settings, retention policies, and log
                  levels.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="auditLogging.enabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Enable Audit Logging</FormLabel>
                        <FormDescription>
                          Enable or disable audit logging for all system events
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
                {form.watch("auditLogging.enabled") && (
                  <>
                    <div className="grid gap-4 md:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="auditLogging.environment"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Environment</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="development"
                                {...field}
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>
                              Environment name (e.g., development, production)
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="auditLogging.region"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Region</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="us-east-1"
                                {...field}
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>
                              Deployment region identifier
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="auditLogging.deploymentId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Deployment ID</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="deploy-2024-12-19-001"
                                {...field}
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>
                              Unique identifier for this deployment
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="auditLogging.retentionDays"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Retention Days</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1}
                                max={3650}
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value, 10))
                                }
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>
                              Days to retain audit logs (1-3650)
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="auditLogging.logLevel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Log Level</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            disabled={updateMutation.isPending}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select log level" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="debug">Debug</SelectItem>
                              <SelectItem value="info">Info</SelectItem>
                              <SelectItem value="warn">Warn</SelectItem>
                              <SelectItem value="error">Error</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Minimum log level to record
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Separator />
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="auditLogging.includeRequestPayload"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">
                                Include Request Payload
                              </FormLabel>
                              <FormDescription>
                                Include request payload in audit logs (may contain
                                sensitive data)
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
                        name="auditLogging.includeResponsePayload"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">
                                Include Response Payload
                              </FormLabel>
                              <FormDescription>
                                Include response payload in audit logs (may
                                contain sensitive data)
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
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Cleanup Jobs Tab */}
          <TabsContent value="cleanup" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Cleanup Jobs Configuration</CardTitle>
                <CardDescription>
                  Configure automated cleanup jobs for old data, expired
                  sessions, and temporary files.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {/* Audit Logs Cleanup */}
                  <AccordionItem value="audit-logs">
                    <AccordionTrigger className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        <span>Audit Logs Cleanup</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                      <FormField
                        control={form.control}
                        name="cleanupJobs.auditLogs.enabled"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Enable Cleanup</FormLabel>
                              <FormDescription>
                                Enable automated cleanup of old audit logs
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
                      {form.watch("cleanupJobs.auditLogs.enabled") && (
                        <>
                          <div className="grid gap-4 md:grid-cols-2">
                            <FormField
                              control={form.control}
                              name="cleanupJobs.auditLogs.schedule"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Cron Schedule</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="0 2 * * *"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    Cron expression (e.g., "0 2 * * *" = daily at 2 AM)
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="cleanupJobs.auditLogs.retentionDays"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Retention Days</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      min={1}
                                      max={3650}
                                      {...field}
                                      onChange={(e) =>
                                        field.onChange(parseInt(e.target.value, 10))
                                      }
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    Days to retain before cleanup
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <FormField
                            control={form.control}
                            name="cleanupJobs.auditLogs.dryRun"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                  <FormLabel className="text-base">Dry Run Mode</FormLabel>
                                  <FormDescription>
                                    Test mode - no actual deletion will occur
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
                        </>
                      )}
                    </AccordionContent>
                  </AccordionItem>

                  {/* Expired Sessions Cleanup */}
                  <AccordionItem value="expired-sessions">
                    <AccordionTrigger className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4" />
                        <span>Expired Sessions Cleanup</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                      <FormField
                        control={form.control}
                        name="cleanupJobs.expiredSessions.enabled"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Enable Cleanup</FormLabel>
                              <FormDescription>
                                Enable automated cleanup of expired sessions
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
                      {form.watch("cleanupJobs.expiredSessions.enabled") && (
                        <>
                          <div className="grid gap-4 md:grid-cols-2">
                            <FormField
                              control={form.control}
                              name="cleanupJobs.expiredSessions.schedule"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Cron Schedule</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="0 * * * *"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    Cron expression (e.g., "0 * * * *" = hourly)
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="cleanupJobs.expiredSessions.retentionDays"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Retention Days</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      min={1}
                                      max={3650}
                                      {...field}
                                      onChange={(e) =>
                                        field.onChange(parseInt(e.target.value, 10))
                                      }
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    Days to retain before cleanup
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <FormField
                            control={form.control}
                            name="cleanupJobs.expiredSessions.dryRun"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                  <FormLabel className="text-base">Dry Run Mode</FormLabel>
                                  <FormDescription>
                                    Test mode - no actual deletion will occur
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
                        </>
                      )}
                    </AccordionContent>
                  </AccordionItem>

                  {/* Old Notifications Cleanup */}
                  <AccordionItem value="old-notifications">
                    <AccordionTrigger className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        <span>Old Notifications Cleanup</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                      <FormField
                        control={form.control}
                        name="cleanupJobs.oldNotifications.enabled"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Enable Cleanup</FormLabel>
                              <FormDescription>
                                Enable automated cleanup of old notifications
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
                      {form.watch("cleanupJobs.oldNotifications.enabled") && (
                        <>
                          <div className="grid gap-4 md:grid-cols-2">
                            <FormField
                              control={form.control}
                              name="cleanupJobs.oldNotifications.schedule"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Cron Schedule</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="0 3 * * 0"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    Cron expression (e.g., "0 3 * * 0" = weekly on Sunday at 3 AM)
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="cleanupJobs.oldNotifications.retentionDays"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Retention Days</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      min={1}
                                      max={3650}
                                      {...field}
                                      onChange={(e) =>
                                        field.onChange(parseInt(e.target.value, 10))
                                      }
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    Days to retain before cleanup
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <FormField
                            control={form.control}
                            name="cleanupJobs.oldNotifications.dryRun"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                  <FormLabel className="text-base">Dry Run Mode</FormLabel>
                                  <FormDescription>
                                    Test mode - no actual deletion will occur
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
                        </>
                      )}
                    </AccordionContent>
                  </AccordionItem>

                  {/* Temporary Files Cleanup */}
                  <AccordionItem value="temporary-files">
                    <AccordionTrigger className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Trash2 className="h-4 w-4" />
                        <span>Temporary Files Cleanup</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                      <FormField
                        control={form.control}
                        name="cleanupJobs.temporaryFiles.enabled"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Enable Cleanup</FormLabel>
                              <FormDescription>
                                Enable automated cleanup of temporary files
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
                      {form.watch("cleanupJobs.temporaryFiles.enabled") && (
                        <>
                          <div className="grid gap-4 md:grid-cols-2">
                            <FormField
                              control={form.control}
                              name="cleanupJobs.temporaryFiles.schedule"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Cron Schedule</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="0 4 * * *"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    Cron expression (e.g., "0 4 * * *" = daily at 4 AM)
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="cleanupJobs.temporaryFiles.retentionDays"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Retention Days</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      min={1}
                                      max={3650}
                                      {...field}
                                      onChange={(e) =>
                                        field.onChange(parseInt(e.target.value, 10))
                                      }
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    Days to retain before cleanup
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <FormField
                            control={form.control}
                            name="cleanupJobs.temporaryFiles.dryRun"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                  <FormLabel className="text-base">Dry Run Mode</FormLabel>
                                  <FormDescription>
                                    Test mode - no actual deletion will occur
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
                        </>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Health Check Tab */}
          <TabsContent value="health" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Health Check Configuration</CardTitle>
                <CardDescription>
                  Configure automated health checks for system components and
                  external services.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="healthCheck.enabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Enable Health Checks</FormLabel>
                        <FormDescription>
                          Enable or disable automated health checks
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
                {form.watch("healthCheck.enabled") && (
                  <>
                    <div className="grid gap-4 md:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="healthCheck.interval"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Check Interval (minutes)</FormLabel>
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
                              Minutes between health checks (1-1440)
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="healthCheck.timeout"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Timeout (seconds)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1}
                                max={300}
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value, 10))
                                }
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>
                              Seconds before health check times out (1-300)
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <Separator />
                    <div className="space-y-4">
                      <FormLabel>Health Check Endpoints</FormLabel>
                      <FormField
                        control={form.control}
                        name="healthCheck.endpoints.database"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Database</FormLabel>
                              <FormDescription>
                                Check database connectivity and health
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
                        name="healthCheck.endpoints.redis"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Redis</FormLabel>
                              <FormDescription>
                                Check Redis connectivity and health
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
                        name="healthCheck.endpoints.externalApis"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">External APIs</FormLabel>
                              <FormDescription>
                                Check external API connectivity (KYC, email, etc.)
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
                    <Separator />
                    <FormField
                      control={form.control}
                      name="healthCheck.alertOnFailure"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Alert on Failure</FormLabel>
                            <FormDescription>
                              Send alerts when health checks fail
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
                    {form.watch("healthCheck.alertOnFailure") && (
                      <FormField
                        control={form.control}
                        name="healthCheck.alertEmail"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Alert Email</FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="admin@sghs.io"
                                {...field}
                                value={field.value ?? ""}
                                onChange={(e) =>
                                  field.onChange(e.target.value || null)
                                }
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>
                              Email address to receive health check failure alerts
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </form>
    </Form>
  );
}

