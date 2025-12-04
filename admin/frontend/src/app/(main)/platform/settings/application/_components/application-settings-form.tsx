"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ApplicationSettings, UpdateApplicationSettingsDto } from "@/types/settings/application";
import { useUpdateApplicationSettings } from "@/hooks/settings/use-application-settings";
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
import { Save, RotateCcw, Server, Globe, CheckCircle, Cookie } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

// Zod schema for validation
const applicationSettingsSchema = z.object({
  server: z.object({
    apiPrefix: z.string().min(1, "API prefix is required"),
    port: z.number().min(1).max(65535),
    nodeEnv: z.enum(["development", "production", "test"]),
  }),
  cors: z.object({
    frontendUrl: z.string().url("Must be a valid URL"),
    credentials: z.boolean(),
    additionalOrigins: z.array(z.string().url("Must be a valid URL")),
  }),
  validation: z.object({
    whitelist: z.boolean(),
    forbidNonWhitelisted: z.boolean(),
    transform: z.boolean(),
  }),
  cookie: z.object({
    secure: z.boolean(),
    sameSite: z.enum(["strict", "lax", "none"]),
    domain: z.string().nullable(),
    maxAge: z.number().min(0),
  }),
});

type ApplicationSettingsFormData = z.infer<typeof applicationSettingsSchema>;

interface ApplicationSettingsFormProps {
  settings: ApplicationSettings;
}

export function ApplicationSettingsForm({ settings }: ApplicationSettingsFormProps) {
  const updateMutation = useUpdateApplicationSettings();
  const [hasChanges, setHasChanges] = useState(false);
  const [additionalOrigins, setAdditionalOrigins] = useState<string[]>(
    settings.cors.additionalOrigins
  );
  const [newOrigin, setNewOrigin] = useState("");

  const form = useForm<ApplicationSettingsFormData>({
    resolver: zodResolver(applicationSettingsSchema),
    defaultValues: {
      server: {
        apiPrefix: settings.server.apiPrefix,
        port: settings.server.port,
        nodeEnv: settings.server.nodeEnv,
      },
      cors: {
        frontendUrl: settings.cors.frontendUrl,
        credentials: settings.cors.credentials,
        additionalOrigins: settings.cors.additionalOrigins,
      },
      validation: {
        whitelist: settings.validation.whitelist,
        forbidNonWhitelisted: settings.validation.forbidNonWhitelisted,
        transform: settings.validation.transform,
      },
      cookie: {
        secure: settings.cookie.secure,
        sameSite: settings.cookie.sameSite,
        domain: settings.cookie.domain,
        maxAge: settings.cookie.maxAge,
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

  // Sync additionalOrigins with form
  React.useEffect(() => {
    form.setValue("cors.additionalOrigins", additionalOrigins);
  }, [additionalOrigins, form]);

  const onSubmit = async (data: ApplicationSettingsFormData) => {
    try {
      const updateData: UpdateApplicationSettingsDto = {
        server: data.server,
        cors: { ...data.cors, additionalOrigins },
        validation: data.validation,
        cookie: data.cookie,
      };

      await updateMutation.mutateAsync(updateData);
      setHasChanges(false);
      form.reset(data); // Update default values
    } catch (error) {
      console.error("Failed to update application settings:", error);
    }
  };

  const handleReset = () => {
    form.reset();
    setAdditionalOrigins(settings.cors.additionalOrigins);
    setHasChanges(false);
    toast.info("Form reset to original values");
  };

  const handleAddOrigin = () => {
    if (newOrigin && !additionalOrigins.includes(newOrigin)) {
      setAdditionalOrigins([...additionalOrigins, newOrigin]);
      setNewOrigin("");
    }
  };

  const handleRemoveOrigin = (origin: string) => {
    setAdditionalOrigins(additionalOrigins.filter((o) => o !== origin));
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
        <Tabs defaultValue="server" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="server" className="flex items-center gap-2">
              <Server className="h-4 w-4" />
              <span className="hidden sm:inline">Server</span>
            </TabsTrigger>
            <TabsTrigger value="cors" className="flex items-center gap-2">
              <Globe className="h-4 w-4" />
              <span className="hidden sm:inline">CORS</span>
            </TabsTrigger>
            <TabsTrigger value="validation" className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Validation</span>
            </TabsTrigger>
            <TabsTrigger value="cookie" className="flex items-center gap-2">
              <Cookie className="h-4 w-4" />
              <span className="hidden sm:inline">Cookies</span>
            </TabsTrigger>
          </TabsList>

          {/* Server Configuration Tab */}
          <TabsContent value="server" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Server Configuration</CardTitle>
                <CardDescription>
                  Configure server port, API prefix, and environment settings.
                  Some changes may require application restart.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="server.apiPrefix"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>API Prefix</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="api"
                            {...field}
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Global API route prefix (e.g., "api")
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="server.port"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Server Port</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={65535}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Server port number (1-65535)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="server.nodeEnv"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Environment</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={updateMutation.isPending}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select environment" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="development">Development</SelectItem>
                          <SelectItem value="production">Production</SelectItem>
                          <SelectItem value="test">Test</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Application environment mode
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="rounded-md bg-muted dark:bg-muted/20 border border-muted dark:border-muted/20 p-3">
                  <p className="text-sm text-muted-foreground dark:text-muted-foreground">
                    <strong>Note:</strong> Changes to server configuration may
                    require application restart to take effect.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* CORS Configuration Tab */}
          <TabsContent value="cors" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>CORS Configuration</CardTitle>
                <CardDescription>
                  Configure Cross-Origin Resource Sharing (CORS) settings for
                  API access.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="cors.frontendUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Primary Frontend URL</FormLabel>
                      <FormControl>
                        <Input
                          type="url"
                          placeholder="https://admin.sghs.io"
                          {...field}
                          disabled={updateMutation.isPending}
                        />
                      </FormControl>
                      <FormDescription>
                        Primary allowed CORS origin
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="cors.credentials"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Allow Credentials
                        </FormLabel>
                        <FormDescription>
                          Allow cookies and authentication headers in CORS
                          requests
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
                <div className="space-y-2">
                  <FormLabel>Additional Allowed Origins</FormLabel>
                  <FormDescription>
                    Add additional frontend URLs that can access the API
                  </FormDescription>
                  <div className="flex gap-2">
                    <Input
                      type="url"
                      placeholder="https://www.sghs.io"
                      value={newOrigin}
                      onChange={(e) => setNewOrigin(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddOrigin();
                        }
                      }}
                      disabled={updateMutation.isPending}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAddOrigin}
                      disabled={!newOrigin || updateMutation.isPending}
                    >
                      Add
                    </Button>
                  </div>
                  {additionalOrigins.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {additionalOrigins.map((origin) => (
                        <Badge
                          key={origin}
                          variant="secondary"
                          className="flex items-center gap-2"
                        >
                          {origin}
                          <button
                            type="button"
                            onClick={() => handleRemoveOrigin(origin)}
                            className="ml-1 hover:text-destructive"
                            disabled={updateMutation.isPending}
                          >
                            ×
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                <div className="rounded-md bg-muted dark:bg-muted/20 border border-muted dark:border-muted/20 p-3">
                  <p className="text-sm text-muted-foreground dark:text-muted-foreground">
                    <strong>Security Note:</strong> Only add trusted origins to
                    prevent unauthorized access to your API.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Validation Pipe Settings Tab */}
          <TabsContent value="validation" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Validation Pipe Settings</CardTitle>
                <CardDescription>
                  Configure request validation and transformation behavior.
                  Advanced settings - usually not changed.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="validation.whitelist"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Whitelist</FormLabel>
                        <FormDescription>
                          Strip non-whitelisted properties from incoming
                          requests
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
                  name="validation.forbidNonWhitelisted"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Forbid Non-Whitelisted
                        </FormLabel>
                        <FormDescription>
                          Reject requests with non-whitelisted properties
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
                  name="validation.transform"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Auto-Transform</FormLabel>
                        <FormDescription>
                          Automatically transform payloads to match DTO classes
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
                    <strong>Advanced Settings:</strong> These settings control
                    how incoming requests are validated and transformed. Changes
                    may affect API behavior.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Cookie Settings Tab */}
          <TabsContent value="cookie" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Cookie Settings</CardTitle>
                <CardDescription>
                  Configure cookie security and expiration settings.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="cookie.maxAge"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Age (seconds)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Cookie expiration time in seconds (604800 = 7 days)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="cookie.domain"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Domain</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Leave empty for current domain"
                            value={field.value ?? ""}
                            onChange={(e) =>
                              field.onChange(e.target.value || null)
                            }
                            disabled={updateMutation.isPending}
                          />
                        </FormControl>
                        <FormDescription>
                          Cookie domain (leave empty for current domain)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="cookie.secure"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Secure Flag</FormLabel>
                        <FormDescription>
                          Only send cookies over HTTPS connections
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
                  name="cookie.sameSite"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SameSite Policy</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={updateMutation.isPending}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select SameSite policy" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="strict">Strict</SelectItem>
                          <SelectItem value="lax">Lax</SelectItem>
                          <SelectItem value="none">None</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Cookie SameSite attribute (Strict = most secure)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="rounded-md bg-muted dark:bg-muted/20 border border-muted dark:border-muted/20 p-3">
                  <p className="text-sm text-muted-foreground dark:text-muted-foreground">
                    <strong>Security Best Practice:</strong> Use "Strict"
                    SameSite policy and enable Secure flag in production for
                    maximum security.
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

