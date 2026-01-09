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
import { Save, RotateCcw, Cookie } from "lucide-react";
import { toast } from "sonner";

// Zod schema for validation
// Only cookie settings that can be changed dynamically via environment variables
const applicationSettingsSchema = z.object({
  cookie: z.object({
    secure: z.boolean(),
    sameSite: z.enum(["strict", "lax", "none"]),
    domain: z.string().nullable(),
  }),
});

type ApplicationSettingsFormData = z.infer<typeof applicationSettingsSchema>;

interface ApplicationSettingsFormProps {
  settings: ApplicationSettings;
}

export function ApplicationSettingsForm({ settings }: ApplicationSettingsFormProps) {
  const updateMutation = useUpdateApplicationSettings();
  const [hasChanges, setHasChanges] = useState(false);

  const form = useForm<ApplicationSettingsFormData>({
    resolver: zodResolver(applicationSettingsSchema),
    defaultValues: {
      cookie: {
        secure: settings.cookie.secure,
        sameSite: settings.cookie.sameSite,
        domain: settings.cookie.domain,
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

  const onSubmit = async (data: ApplicationSettingsFormData) => {
    try {
      const updateData: UpdateApplicationSettingsDto = {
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

        {/* Cookie Settings */}
        <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Cookie Settings</CardTitle>
                <CardDescription>
                Configure cookie security settings. These settings are applied via environment variables and take effect on next cookie creation (login/session refresh).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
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
                      Cookie domain (leave empty for current domain). Set via COOKIE_DOMAIN environment variable.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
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
                  <strong>Note:</strong> Cookie maxAge is managed by session settings in Security & Authentication. 
                  These settings are configured via environment variables (COOKIE_SECURE, COOKIE_SAME_SITE, COOKIE_DOMAIN) 
                  and take effect on next cookie creation.
                  </p>
                </div>
              </CardContent>
            </Card>
        </div>
      </form>
    </Form>
  );
}

