"use client";

import React, { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  RateLimitingSettings,
  UpdateRateLimitingSettingsDto,
} from "@/types/settings/rate-limiting";
import { useUpdateRateLimitingSettings } from "@/hooks/settings/use-rate-limiting-settings";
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
import { Save, RotateCcw, Gauge, Zap, FileCheck, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Separator } from "@/components/ui/separator";

// Common file types
const COMMON_FILE_TYPES = [
  { value: "image/jpeg", label: "JPEG Image" },
  { value: "image/png", label: "PNG Image" },
  { value: "image/gif", label: "GIF Image" },
  { value: "image/webp", label: "WebP Image" },
  { value: "application/pdf", label: "PDF Document" },
  { value: "text/csv", label: "CSV File" },
  { value: "application/vnd.ms-excel", label: "Excel File" },
  { value: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", label: "Excel (XLSX)" },
  { value: "application/json", label: "JSON File" },
  { value: "text/plain", label: "Text File" },
];

// Zod schema for validation
const rateLimitConfigSchema = z.object({
  enabled: z.boolean(),
  windowMs: z.number().min(1000).max(3600000), // 1 second to 1 hour
  maxRequests: z.number().min(1).max(10000),
  skipSuccessfulRequests: z.boolean(),
  skipFailedRequests: z.boolean(),
  message: z.string().min(1),
});

const rateLimitingSettingsSchema = z.object({
  global: rateLimitConfigSchema,
  endpoints: z.object({
    auth: rateLimitConfigSchema,
    api: rateLimitConfigSchema,
    upload: rateLimitConfigSchema,
  }),
  throttling: z.object({
    enabled: z.boolean(),
    ttl: z.number().min(1).max(3600), // 1 second to 1 hour
    limit: z.number().min(1).max(10000),
    storage: z.enum(["memory", "redis"]),
  }),
  validation: z.object({
    maxFileSize: z.number().min(1024).max(1073741824), // 1KB to 1GB
    allowedFileTypes: z.array(z.string()),
    maxQueryDepth: z.number().min(1).max(100),
    maxQueryComplexity: z.number().min(1).max(10000),
    enableStrictValidation: z.boolean(),
  }),
});

type RateLimitingSettingsFormData = z.infer<typeof rateLimitingSettingsSchema>;

interface RateLimitingSettingsFormProps {
  settings: RateLimitingSettings;
}

export function RateLimitingSettingsForm({
  settings,
}: RateLimitingSettingsFormProps) {
  const updateMutation = useUpdateRateLimitingSettings();
  const [hasChanges, setHasChanges] = useState(false);

  const form = useForm<RateLimitingSettingsFormData>({
    resolver: zodResolver(rateLimitingSettingsSchema),
    defaultValues: {
      global: settings.global,
      endpoints: settings.endpoints,
      throttling: settings.throttling,
      validation: settings.validation,
    },
  });

  const {
    fields: allowedFileTypesFields,
    append: appendAllowedFileType,
    remove: removeAllowedFileType,
  } = useFieldArray<RateLimitingSettingsFormData>({
    control: form.control,
    // @ts-ignore - useFieldArray has type issues with nested paths
    name: "validation.allowedFileTypes",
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

  const onSubmit = async (data: RateLimitingSettingsFormData) => {
    try {
      const updateData: UpdateRateLimitingSettingsDto = {
        global: data.global,
        endpoints: data.endpoints,
        throttling: data.throttling,
        validation: {
          ...data.validation,
          allowedFileTypes: data.validation.allowedFileTypes.filter(
            (type) => type.trim() !== ""
          ),
        },
      };

      await updateMutation.mutateAsync(updateData);
      setHasChanges(false);
      form.reset(data); // Update default values
    } catch (error) {
      console.error("Failed to update Rate Limiting & Validation settings:", error);
    }
  };

  const handleReset = () => {
    form.reset();
    setHasChanges(false);
    toast.info("Form reset to original values");
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  const formatTime = (ms: number): string => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    if (ms < 3600000) return `${(ms / 60000).toFixed(1)}m`;
    return `${(ms / 3600000).toFixed(1)}h`;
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
        <Tabs defaultValue="global" className="w-full">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
            <TabsTrigger value="global" className="flex items-center gap-2">
              <Gauge className="h-4 w-4" />
              <span className="hidden sm:inline">Global</span>
            </TabsTrigger>
            <TabsTrigger value="endpoints" className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              <span className="hidden sm:inline">Endpoints</span>
            </TabsTrigger>
            <TabsTrigger value="throttling" className="flex items-center gap-2">
              <Gauge className="h-4 w-4" />
              <span className="hidden sm:inline">Throttling</span>
            </TabsTrigger>
            <TabsTrigger value="validation" className="flex items-center gap-2">
              <FileCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Validation</span>
            </TabsTrigger>
          </TabsList>

          {/* Global Rate Limiting Tab */}
          <TabsContent value="global" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Global Rate Limiting</CardTitle>
                <CardDescription>
                  Configure global rate limiting settings that apply to all API
                  endpoints.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="global.enabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Enable Global Rate Limiting</FormLabel>
                        <FormDescription>
                          Enable or disable global rate limiting for all endpoints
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
                {form.watch("global.enabled") && (
                  <>
                    <div className="grid gap-4 md:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="global.windowMs"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Time Window (milliseconds)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1000}
                                max={3600000}
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value, 10))
                                }
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>
                              Current: {formatTime(field.value)}
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="global.maxRequests"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Max Requests per Window</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1}
                                max={10000}
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value, 10))
                                }
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>
                              Maximum number of requests allowed in the time window
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="global.message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Error Message</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Too many requests, please try again later."
                              {...field}
                              disabled={updateMutation.isPending}
                            />
                          </FormControl>
                          <FormDescription>
                            Message shown when rate limit is exceeded
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Separator />
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="global.skipSuccessfulRequests"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">
                                Skip Successful Requests
                              </FormLabel>
                              <FormDescription>
                                Don't count successful requests towards the limit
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
                        name="global.skipFailedRequests"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">
                                Skip Failed Requests
                              </FormLabel>
                              <FormDescription>
                                Don't count failed requests towards the limit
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

          {/* Endpoint-Specific Rate Limiting Tab */}
          <TabsContent value="endpoints" className="space-y-4 mt-6">
            {/* Authentication Endpoints */}
            <Card>
              <CardHeader>
                <CardTitle>Authentication Endpoints</CardTitle>
                <CardDescription>
                  Rate limiting settings for authentication endpoints (login,
                  register, etc.).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="endpoints.auth.enabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Enable Rate Limiting</FormLabel>
                        <FormDescription>
                          Enable rate limiting for authentication endpoints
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
                {form.watch("endpoints.auth.enabled") && (
                  <>
                    <div className="grid gap-4 md:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="endpoints.auth.windowMs"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Time Window (milliseconds)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1000}
                                max={3600000}
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value, 10))
                                }
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>
                              Current: {formatTime(field.value)}
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="endpoints.auth.maxRequests"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Max Requests per Window</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1}
                                max={10000}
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
                    <FormField
                      control={form.control}
                      name="endpoints.auth.message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Error Message</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Too many authentication attempts..."
                              {...field}
                              disabled={updateMutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex items-center gap-4">
                      <FormField
                        control={form.control}
                        name="endpoints.auth.skipSuccessfulRequests"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Skip Successful</FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="endpoints.auth.skipFailedRequests"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Skip Failed</FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* API Endpoints */}
            <Card>
              <CardHeader>
                <CardTitle>API Endpoints</CardTitle>
                <CardDescription>
                  Rate limiting settings for general API endpoints.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="endpoints.api.enabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Enable Rate Limiting</FormLabel>
                        <FormDescription>
                          Enable rate limiting for API endpoints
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
                {form.watch("endpoints.api.enabled") && (
                  <>
                    <div className="grid gap-4 md:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="endpoints.api.windowMs"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Time Window (milliseconds)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1000}
                                max={3600000}
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value, 10))
                                }
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>
                              Current: {formatTime(field.value)}
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="endpoints.api.maxRequests"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Max Requests per Window</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1}
                                max={10000}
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
                    <FormField
                      control={form.control}
                      name="endpoints.api.message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Error Message</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="API rate limit exceeded..."
                              {...field}
                              disabled={updateMutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex items-center gap-4">
                      <FormField
                        control={form.control}
                        name="endpoints.api.skipSuccessfulRequests"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Skip Successful</FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="endpoints.api.skipFailedRequests"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Skip Failed</FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Upload Endpoints */}
            <Card>
              <CardHeader>
                <CardTitle>Upload Endpoints</CardTitle>
                <CardDescription>
                  Rate limiting settings for file upload endpoints.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="endpoints.upload.enabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Enable Rate Limiting</FormLabel>
                        <FormDescription>
                          Enable rate limiting for upload endpoints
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
                {form.watch("endpoints.upload.enabled") && (
                  <>
                    <div className="grid gap-4 md:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="endpoints.upload.windowMs"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Time Window (milliseconds)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1000}
                                max={3600000}
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value, 10))
                                }
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>
                              Current: {formatTime(field.value)}
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="endpoints.upload.maxRequests"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Max Requests per Window</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1}
                                max={10000}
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
                    <FormField
                      control={form.control}
                      name="endpoints.upload.message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Error Message</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Upload rate limit exceeded..."
                              {...field}
                              disabled={updateMutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex items-center gap-4">
                      <FormField
                        control={form.control}
                        name="endpoints.upload.skipSuccessfulRequests"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Skip Successful</FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="endpoints.upload.skipFailedRequests"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Skip Failed</FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Throttling Tab */}
          <TabsContent value="throttling" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Request Throttling</CardTitle>
                <CardDescription>
                  Configure request throttling to prevent abuse and ensure fair
                  resource usage.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="throttling.enabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Enable Throttling</FormLabel>
                        <FormDescription>
                          Enable or disable request throttling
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
                {form.watch("throttling.enabled") && (
                  <>
                    <div className="grid gap-4 md:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="throttling.ttl"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>TTL (seconds)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1}
                                max={3600}
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value, 10))
                                }
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>
                              Time to live for throttle records
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="throttling.limit"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Request Limit</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1}
                                max={10000}
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value, 10))
                                }
                                disabled={updateMutation.isPending}
                              />
                            </FormControl>
                            <FormDescription>
                              Maximum requests per TTL period
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="throttling.storage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Storage Backend</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            disabled={updateMutation.isPending}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select storage" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="memory">Memory</SelectItem>
                              <SelectItem value="redis">Redis</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Storage backend for throttle records
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Validation Rules Tab */}
          <TabsContent value="validation" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Validation Rules</CardTitle>
                    <CardDescription>
                      Configure file upload limits, query restrictions, and
                      validation rules.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => appendAllowedFileType("" as any)}
                    disabled={updateMutation.isPending}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add File Type
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="validation.maxFileSize"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max File Size (bytes)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1024}
                            max={1073741824}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Current: {formatFileSize(field.value)}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="validation.maxQueryDepth"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Query Depth</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={100}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Maximum depth for GraphQL queries
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="validation.maxQueryComplexity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Query Complexity</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={10000}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Maximum complexity score for queries
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <Separator />
                <div className="space-y-2">
                  <FormLabel>Allowed File Types</FormLabel>
                  {allowedFileTypesFields.map((field, index) => (
                    <div key={field.id} className="flex items-center gap-2">
                      <FormField
                        control={form.control}
                        name={`validation.allowedFileTypes.${index}`}
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              disabled={updateMutation.isPending}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select file type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {COMMON_FILE_TYPES.map((type) => (
                                  <SelectItem key={type.value} value={type.value}>
                                    {type.label}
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
                        onClick={() => removeAllowedFileType(index)}
                        disabled={updateMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
                <Separator />
                <FormField
                  control={form.control}
                  name="validation.enableStrictValidation"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Enable Strict Validation
                        </FormLabel>
                        <FormDescription>
                          Enable strict validation mode for all requests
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

