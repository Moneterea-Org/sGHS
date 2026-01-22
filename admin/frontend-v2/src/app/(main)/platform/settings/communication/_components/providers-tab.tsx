"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, Plus, ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { useEmailSettings, useUpdateEmailSettings } from "@/hooks/use-email-settings";
import { toast } from "sonner";
import { ErrorHandler } from "@/lib/errors/handler";
import type { EmailProviderType, EmailProviderConfig } from "@/lib/api/email-settings";

const PROVIDER_OPTIONS: { value: EmailProviderType; label: string }[] = [
  { value: "resend", label: "Resend" },
  { value: "sendgrid", label: "SendGrid" },
  { value: "ses", label: "Amazon SES" },
  { value: "mailgun", label: "Mailgun" },
  { value: "postmark", label: "Postmark" },
];

export function ProvidersTab() {
  const { data: settings, isLoading, error } = useEmailSettings();
  const updateSettings = useUpdateEmailSettings();
  const [expandedProviders, setExpandedProviders] = useState<Set<string>>(new Set());
  const [editingProviders, setEditingProviders] = useState<Map<string, Partial<EmailProviderConfig>>>(new Map());
  const [defaultProvider, setDefaultProvider] = useState<EmailProviderType>("resend");
  const [securityEmail, setSecurityEmail] = useState("");
  const [providerAssignment, setProviderAssignment] = useState({
    notifications: "resend" as EmailProviderType,
    marketing: "resend" as EmailProviderType,
    securityAlerts: "resend" as EmailProviderType,
    systemUpdates: "resend" as EmailProviderType,
    transactional: "resend" as EmailProviderType,
  });
  const [showAddProvider, setShowAddProvider] = useState(false);
  const [newProvider, setNewProvider] = useState<Partial<EmailProviderConfig>>({
    provider: "resend",
    apiKey: "",
    fromEmail: "",
    fromName: "",
    enabled: false,
  });

  useEffect(() => {
    if (settings) {
      setDefaultProvider(settings.defaultProvider);
      setSecurityEmail(settings.securityEmail);
      setProviderAssignment(settings.providerAssignment);
      // Initialize editing state for all providers
      const editingMap = new Map<string, Partial<EmailProviderConfig>>();
      settings.providers.forEach((provider) => {
        if (provider.id) {
          editingMap.set(provider.id, { ...provider });
        }
      });
      setEditingProviders(editingMap);
    }
  }, [settings]);

  const toggleProviderExpanded = (providerId: string) => {
    const newExpanded = new Set(expandedProviders);
    if (newExpanded.has(providerId)) {
      newExpanded.delete(providerId);
    } else {
      newExpanded.add(providerId);
    }
    setExpandedProviders(newExpanded);
  };

  const handleProviderChange = (providerId: string, field: keyof EmailProviderConfig, value: any) => {
    const newEditing = new Map(editingProviders);
    const current = newEditing.get(providerId) || {};
    newEditing.set(providerId, { ...current, [field]: value });
    setEditingProviders(newEditing);
  };

  const handleAddProvider = () => {
    if (!newProvider.provider || !newProvider.apiKey || !newProvider.fromEmail || !newProvider.fromName) {
      toast.error("Please fill in all required fields");
      return;
    }

    const existingProvider = settings?.providers.find((p) => p.provider === newProvider.provider);
    if (existingProvider) {
      toast.error("This provider already exists");
      return;
    }

    const updatedProviders = [...(settings?.providers || []), newProvider as EmailProviderConfig];
    updateSettings.mutate(
      {
        providers: updatedProviders,
      },
      {
        onSuccess: () => {
          toast.success("Provider added successfully");
          setShowAddProvider(false);
          setNewProvider({
            provider: "resend",
            apiKey: "",
            fromEmail: "",
            fromName: "",
            enabled: false,
          });
        },
        onError: (error) => {
          const apiError = ErrorHandler.parseApiError(error);
          toast.error("Failed to add provider", {
            description: ErrorHandler.getUserMessage(apiError),
          });
        },
      },
    );
  };

  const handleDeleteProvider = (providerId: string) => {
    if (!providerId) return;

    const updatedProviders = settings?.providers.filter((p) => p.id !== providerId) || [];
    updateSettings.mutate(
      {
        providers: updatedProviders,
      },
      {
        onSuccess: () => {
          toast.success("Provider deleted successfully");
        },
        onError: (error) => {
          const apiError = ErrorHandler.parseApiError(error);
          toast.error("Failed to delete provider", {
            description: ErrorHandler.getUserMessage(apiError),
          });
        },
      },
    );
  };

  const handleSaveProvider = (providerId: string) => {
    const edited = editingProviders.get(providerId);
    if (!edited) return;

    const updatedProviders = settings?.providers.map((p) => (p.id === providerId ? { ...p, ...edited } : p)) || [];
    updateSettings.mutate(
      {
        providers: updatedProviders,
      },
      {
        onSuccess: () => {
          toast.success("Provider updated successfully");
        },
        onError: (error) => {
          const apiError = ErrorHandler.parseApiError(error);
          toast.error("Failed to update provider", {
            description: ErrorHandler.getUserMessage(apiError),
          });
        },
      },
    );
  };

  const handleSaveSettings = () => {
    updateSettings.mutate(
      {
        defaultProvider,
        securityEmail,
        providerAssignment,
      },
      {
        onSuccess: () => {
          toast.success("Settings updated successfully");
        },
        onError: (error) => {
          const apiError = ErrorHandler.parseApiError(error);
          toast.error("Failed to update settings", {
            description: ErrorHandler.getUserMessage(apiError),
          });
        },
      },
    );
  };

  const isSubmitting = updateSettings.isPending;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Email Providers</h2>
          <p className="text-muted-foreground text-sm">Configure email service providers and SMTP settings.</p>
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </CardHeader>
          <CardContent className="space-y-6">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Email Providers</h2>
          <p className="text-muted-foreground text-sm">Configure email service providers and SMTP settings.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Unable to load email provider settings. Please try again.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Email Providers</h2>
        <p className="text-muted-foreground text-sm">Configure email service providers and SMTP settings.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Email Provider Configuration</CardTitle>
              <CardDescription>Configure multiple email providers and their API keys.</CardDescription>
            </div>
            <Button onClick={() => setShowAddProvider(!showAddProvider)} variant="outline" size="sm">
              <Plus className="mr-2 size-4" />
              Add Provider
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {showAddProvider && (
            <div className="rounded-lg border p-4 space-y-4 bg-muted/50">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">Add New Provider</h3>
                <Button variant="ghost" size="sm" onClick={() => setShowAddProvider(false)}>
                  Cancel
                </Button>
              </div>
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="space-y-2 flex-1">
                  <Label>Provider</Label>
                  <Select
                    value={newProvider.provider}
                    onValueChange={(value) => setNewProvider({ ...newProvider, provider: value as EmailProviderType })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select provider" />
                    </SelectTrigger>
                    <SelectContent>
                      {PROVIDER_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 flex-1">
                  <Label>API Key</Label>
                  <Input
                    type="password"
                    value={newProvider.apiKey}
                    onChange={(e) => setNewProvider({ ...newProvider, apiKey: e.target.value })}
                    placeholder="Enter API key"
                    className="w-full"
                  />
                </div>
                <div className="space-y-2 flex-1">
                  <Label>From Email</Label>
                  <Input
                    type="email"
                    value={newProvider.fromEmail}
                    onChange={(e) => setNewProvider({ ...newProvider, fromEmail: e.target.value })}
                    placeholder="noreply@example.com"
                    className="w-full"
                  />
                </div>
                <div className="space-y-2 flex-1">
                  <Label>From Name</Label>
                  <Input
                    value={newProvider.fromName}
                    onChange={(e) => setNewProvider({ ...newProvider, fromName: e.target.value })}
                    placeholder="Company Name"
                    className="w-full"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={newProvider.enabled ?? false}
                    onCheckedChange={(checked) => setNewProvider({ ...newProvider, enabled: checked })}
                  />
                  <Label>Enabled</Label>
                </div>
                <Button onClick={handleAddProvider} disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Add Provider
                </Button>
              </div>
            </div>
          )}

          {settings?.providers.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              No providers configured. Click "Add Provider" to get started.
            </div>
          ) : (
            <div className="space-y-3">
              {settings?.providers.map((provider) => {
                const isExpanded = expandedProviders.has(provider.id || "");
                const edited = editingProviders.get(provider.id || "") || provider;
                const providerLabel = PROVIDER_OPTIONS.find((opt) => opt.value === provider.provider)?.label || provider.provider;

                return (
                  <div key={provider.id} className="rounded-lg border">
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-3 flex-1">
                        <button
                          onClick={() => toggleProviderExpanded(provider.id || "")}
                          className="flex items-center gap-2 hover:text-primary transition-colors"
                        >
                          {isExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                          <span className="font-medium">{providerLabel}</span>
                        </button>
                        {provider.id && defaultProvider === provider.provider && (
                          <Badge variant="default">Default</Badge>
                        )}
                        <Badge variant={provider.enabled ? "default" : "secondary"}>
                          {provider.enabled ? "Enabled" : "Disabled"}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={provider.enabled}
                          onCheckedChange={(checked) => {
                            handleProviderChange(provider.id || "", "enabled", checked);
                            handleSaveProvider(provider.id || "");
                          }}
                          disabled={isSubmitting}
                        />
                        {provider.id && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteProvider(provider.id || "")}
                            disabled={isSubmitting}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                    {isExpanded && (
                      <div className="border-t p-4 space-y-4 bg-muted/30">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <Label>API Key</Label>
                            <Input
                              type="password"
                              value={edited.apiKey || ""}
                              onChange={(e) => handleProviderChange(provider.id || "", "apiKey", e.target.value)}
                              placeholder="Enter API key"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>From Email</Label>
                            <Input
                              type="email"
                              value={edited.fromEmail || ""}
                              onChange={(e) => handleProviderChange(provider.id || "", "fromEmail", e.target.value)}
                              placeholder="noreply@example.com"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>From Name</Label>
                            <Input
                              value={edited.fromName || ""}
                              onChange={(e) => handleProviderChange(provider.id || "", "fromName", e.target.value)}
                              placeholder="Company Name"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end">
                          <Button
                            onClick={() => handleSaveProvider(provider.id || "")}
                            disabled={isSubmitting}
                            size="sm"
                          >
                            {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                            Save Changes
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Default Settings</CardTitle>
          <CardDescription>Configure default provider and security email address.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="space-y-2 flex-1">
              <Label htmlFor="default-provider">Default provider used when no specific assignment is made</Label>
              <Select value={defaultProvider} onValueChange={(value) => setDefaultProvider(value as EmailProviderType)}>
                <SelectTrigger id="default-provider" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {settings?.providers && settings.providers.length > 0 ? (
                    settings.providers
                      .filter((p) => p.enabled)
                      .map((provider) => {
                        const label = PROVIDER_OPTIONS.find((opt) => opt.value === provider.provider)?.label || provider.provider;
                        return (
                          <SelectItem key={provider.id} value={provider.provider}>
                            {label}
                          </SelectItem>
                        );
                      })
                  ) : (
                    PROVIDER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {settings?.providers.length === 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  No providers configured. Default provider will be used when providers are added.
                </p>
              )}
            </div>

            <div className="space-y-2 flex-1">
              <Label htmlFor="security-email">Email address for security alerts and notifications</Label>
              <Input
                id="security-email"
                type="email"
                value={securityEmail}
                onChange={(e) => setSecurityEmail(e.target.value)}
                placeholder="security@sghs.so"
                className="w-full"
              />
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={handleSaveSettings} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Updating...
              </>
            ) : (
              "Update Settings"
            )}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Provider Assignment</CardTitle>
          <CardDescription>Assign specific providers for different email types.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="space-y-2 flex-1">
              <Label htmlFor="assignment-notifications">Notifications</Label>
              <Select
                value={providerAssignment.notifications}
                onValueChange={(value) =>
                  setProviderAssignment({ ...providerAssignment, notifications: value as EmailProviderType })
                }
              >
                <SelectTrigger id="assignment-notifications" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {settings?.providers && settings.providers.length > 0 ? (
                    settings.providers
                      .filter((p) => p.enabled)
                      .map((provider) => {
                        const label = PROVIDER_OPTIONS.find((opt) => opt.value === provider.provider)?.label || provider.provider;
                        return (
                          <SelectItem key={provider.id} value={provider.provider}>
                            {label}
                          </SelectItem>
                        );
                      })
                  ) : (
                    PROVIDER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 flex-1">
              <Label htmlFor="assignment-marketing">Marketing</Label>
              <Select
                value={providerAssignment.marketing}
                onValueChange={(value) =>
                  setProviderAssignment({ ...providerAssignment, marketing: value as EmailProviderType })
                }
              >
                <SelectTrigger id="assignment-marketing" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {settings?.providers && settings.providers.length > 0 ? (
                    settings.providers
                      .filter((p) => p.enabled)
                      .map((provider) => {
                        const label = PROVIDER_OPTIONS.find((opt) => opt.value === provider.provider)?.label || provider.provider;
                        return (
                          <SelectItem key={provider.id} value={provider.provider}>
                            {label}
                          </SelectItem>
                        );
                      })
                  ) : (
                    PROVIDER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 flex-1">
              <Label htmlFor="assignment-security-alerts">Security Alerts</Label>
              <Select
                value={providerAssignment.securityAlerts}
                onValueChange={(value) =>
                  setProviderAssignment({ ...providerAssignment, securityAlerts: value as EmailProviderType })
                }
              >
                <SelectTrigger id="assignment-security-alerts" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {settings?.providers && settings.providers.length > 0 ? (
                    settings.providers
                      .filter((p) => p.enabled)
                      .map((provider) => {
                        const label = PROVIDER_OPTIONS.find((opt) => opt.value === provider.provider)?.label || provider.provider;
                        return (
                          <SelectItem key={provider.id} value={provider.provider}>
                            {label}
                          </SelectItem>
                        );
                      })
                  ) : (
                    PROVIDER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 flex-1">
              <Label htmlFor="assignment-system-updates">System Updates</Label>
              <Select
                value={providerAssignment.systemUpdates}
                onValueChange={(value) =>
                  setProviderAssignment({ ...providerAssignment, systemUpdates: value as EmailProviderType })
                }
              >
                <SelectTrigger id="assignment-system-updates" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {settings?.providers && settings.providers.length > 0 ? (
                    settings.providers
                      .filter((p) => p.enabled)
                      .map((provider) => {
                        const label = PROVIDER_OPTIONS.find((opt) => opt.value === provider.provider)?.label || provider.provider;
                        return (
                          <SelectItem key={provider.id} value={provider.provider}>
                            {label}
                          </SelectItem>
                        );
                      })
                  ) : (
                    PROVIDER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 flex-1">
              <Label htmlFor="assignment-transactional">Transactional</Label>
              <Select
                value={providerAssignment.transactional}
                onValueChange={(value) =>
                  setProviderAssignment({ ...providerAssignment, transactional: value as EmailProviderType })
                }
              >
                <SelectTrigger id="assignment-transactional" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {settings?.providers && settings.providers.length > 0 ? (
                    settings.providers
                      .filter((p) => p.enabled)
                      .map((provider) => {
                        const label = PROVIDER_OPTIONS.find((opt) => opt.value === provider.provider)?.label || provider.provider;
                        return (
                          <SelectItem key={provider.id} value={provider.provider}>
                            {label}
                          </SelectItem>
                        );
                      })
                  ) : (
                    PROVIDER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={handleSaveSettings} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Updating...
              </>
            ) : (
              "Update Assignments"
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
