"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Loader2, Plus, Trash2, Eye, Save, X } from "lucide-react";
import { useEmailTemplates, useCreateEmailTemplate, useUpdateEmailTemplate, useDeleteEmailTemplate } from "@/hooks/use-email-templates";
import { toast } from "sonner";
import { ErrorHandler } from "@/lib/errors/handler";
import type { EmailTemplate } from "@/lib/api/email-templates";

const TEMPLATE_TYPES = [
  { value: "SIGNUP", label: "Signup" },
  { value: "WELCOME", label: "Welcome" },
  { value: "PASSWORD_RESET", label: "Password Reset" },
  { value: "ACCOUNT_LOCKED", label: "Account Locked" },
  { value: "PASSWORD_CHANGED", label: "Password Changed" },
  { value: "PASSWORD_RESET_CONFIRMATION", label: "Password Reset Confirmation" },
  { value: "PASSWORD_EXPIRY_WARNING", label: "Password Expiry Warning" },
  { value: "SECURITY_ALERT_INFO", label: "Security Alert (Info)" },
  { value: "SECURITY_ALERT_WARNING", label: "Security Alert (Warning)" },
  { value: "SECURITY_ALERT_CRITICAL", label: "Security Alert (Critical)" },
  { value: "SUPER_ADMIN_LOGIN_NOTIFICATION", label: "Super Admin Login Notification" },
  { value: "SUSPICIOUS_ACTIVITY_ALERT", label: "Suspicious Activity Alert" },
  { value: "MFA_SETUP_REMINDER", label: "MFA Setup Reminder" },
  { value: "EMAIL_VERIFICATION", label: "Email Verification" },
  { value: "NEW_LOGIN_ALERT", label: "New Login Alert" },
  { value: "AUTH_OTP_CODE", label: "Auth OTP Code" },
  { value: "AUTH_MAGIC_LINK", label: "Auth Magic Link" },
  { value: "AUTH_DEVICE_VERIFY", label: "Auth Device Verify" },
  { value: "KYC_SUBMISSION", label: "KYC Submission" },
  { value: "KYC_RESUBMISSION", label: "KYC Resubmission" },
  { value: "KYC_APPROVAL", label: "KYC Approval" },
  { value: "KYC_REJECTION", label: "KYC Rejection" },
  { value: "KYC_ACTION_REQUIRED", label: "KYC Action Required" },
  { value: "KYC_STEP_COMPLETED", label: "KYC Step Completed" },
  { value: "KYC_STEP_FAILED", label: "KYC Step Failed" },
  { value: "BUSINESS_KYC_SUBMISSION", label: "Business KYC Submission" },
  { value: "BUSINESS_KYC_APPROVAL", label: "Business KYC Approval" },
  { value: "BUSINESS_KYC_REJECTION", label: "Business KYC Rejection" },
  { value: "FIAT_DEPOSIT_RECEIVED", label: "Fiat Deposit Received" },
  { value: "MINT_SUCCESS", label: "Mint Success" },
  { value: "REDEMPTION_INITIATED", label: "Redemption Initiated" },
  { value: "FIAT_DISBURSED", label: "Fiat Disbursed" },
  { value: "MONTHLY_ATTESTATION", label: "Monthly Attestation" },
];

export function EmailTemplatesTab() {
  const { data: templates, isLoading, error } = useEmailTemplates();
  const createTemplate = useCreateEmailTemplate();
  const updateTemplate = useUpdateEmailTemplate();
  const deleteTemplate = useDeleteEmailTemplate();

  const [expandedTemplates, setExpandedTemplates] = useState<string[]>([]);
  const [editingTemplates, setEditingTemplates] = useState<Map<string, Partial<EmailTemplate>>>(new Map());
  const [previewTemplates, setPreviewTemplates] = useState<Set<string>>(new Set());
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState<string | null>(null);
  const [newTemplate, setNewTemplate] = useState({
    title: "",
    subject: "",
    content: "",
    description: "",
    templateType: "",
    isEnabled: true,
  });
  const [filterType, setFilterType] = useState<string>("all");

  const togglePreview = (templateId: string) => {
    const newPreview = new Set(previewTemplates);
    const isCurrentlyPreviewing = newPreview.has(templateId);
    
    if (isCurrentlyPreviewing) {
      newPreview.delete(templateId);
    } else {
      newPreview.add(templateId);
      // Ensure the accordion is expanded when showing preview
      if (!expandedTemplates.includes(templateId)) {
        setExpandedTemplates([...expandedTemplates, templateId]);
      }
    }
    setPreviewTemplates(newPreview);
  };

  const handleTemplateChange = (templateId: string, field: keyof EmailTemplate, value: any) => {
    const newEditing = new Map(editingTemplates);
    const current = newEditing.get(templateId) || templates?.find((t) => t.id === templateId) || {};
    newEditing.set(templateId, { ...current, [field]: value });
    setEditingTemplates(newEditing);
  };

  const handleSaveTemplate = (templateId: string) => {
    const edited = editingTemplates.get(templateId);
    if (!edited) return;

    updateTemplate.mutate(
      {
        id: templateId,
        data: {
          title: edited.title,
          subject: edited.subject,
          content: edited.content,
          description: edited.description ?? undefined,
          isEnabled: edited.isEnabled,
          templateType: edited.templateType ?? undefined,
        },
      },
      {
        onSuccess: () => {
          const newEditing = new Map(editingTemplates);
          newEditing.delete(templateId);
          setEditingTemplates(newEditing);
        },
      },
    );
  };

  const handleCreateTemplate = () => {
    if (!newTemplate.title || !newTemplate.subject || !newTemplate.content) {
      toast.error("Please fill in all required fields");
      return;
    }

    createTemplate.mutate(
      {
        title: newTemplate.title,
        subject: newTemplate.subject,
        content: newTemplate.content,
        description: newTemplate.description || undefined,
        templateType: newTemplate.templateType || undefined,
        isEnabled: newTemplate.isEnabled,
      },
      {
        onSuccess: () => {
          setShowCreateForm(false);
          setNewTemplate({
            title: "",
            subject: "",
            content: "",
            description: "",
            templateType: "",
            isEnabled: true,
          });
        },
      },
    );
  };

  const handleDeleteTemplate = (templateId: string, templateTitle: string) => {
    deleteTemplate.mutate(templateId, {
      onSuccess: () => {
        setExpandedTemplates(expandedTemplates.filter((id) => id !== templateId));
        setOpenDeleteDialog(null); // Close dialog only on success
      },
      onError: () => {
        // Dialog stays open on error so user can try again or cancel
      },
    });
  };

  const handleToggleEnabled = (template: EmailTemplate) => {
    updateTemplate.mutate({
      id: template.id,
      data: { isEnabled: !template.isEnabled },
    });
  };

  const filteredTemplates = templates?.filter((template) => {
    if (filterType === "all") return true;
    if (filterType === "custom") return !template.templateType;
    return template.templateType === filterType;
  }) || [];

  const isSubmitting = createTemplate.isPending || updateTemplate.isPending || deleteTemplate.isPending;
  const isDeleting = deleteTemplate.isPending;
  const isSaving = updateTemplate.isPending || createTemplate.isPending;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Email Templates</h2>
          <p className="text-muted-foreground text-sm">Manage email templates for various communication types.</p>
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
          <h2 className="text-xl font-semibold">Email Templates</h2>
          <p className="text-muted-foreground text-sm">Manage email templates for various communication types.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Unable to load email templates. Please try again.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Email Templates</h2>
        <p className="text-muted-foreground text-sm">Manage email templates for various communication types.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Email Template Management</CardTitle>
              <CardDescription>Create and manage email templates for different communication scenarios.</CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Templates</SelectItem>
                  <SelectItem value="custom">Custom Templates</SelectItem>
                  {TEMPLATE_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={() => setShowCreateForm(!showCreateForm)} variant="outline" size="sm" disabled={isSubmitting}>
                <Plus className="mr-2 size-4" />
                Create Template
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {showCreateForm && (
            <div className="rounded-lg border p-6 space-y-4 bg-muted/50">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-lg">Create New Template</h3>
                <Button variant="ghost" size="sm" onClick={() => setShowCreateForm(false)} disabled={isSubmitting}>
                  <X className="size-4" />
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Title *</Label>
                  <Input
                    value={newTemplate.title}
                    onChange={(e) => setNewTemplate({ ...newTemplate, title: e.target.value })}
                    placeholder="Welcome Email"
                    disabled={isSubmitting}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Template Type (Optional)</Label>
                  <Select
                    value={newTemplate.templateType}
                    onValueChange={(value) => setNewTemplate({ ...newTemplate, templateType: value === "none" ? "" : value })}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select type (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None (Custom Template)</SelectItem>
                      {TEMPLATE_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Subject *</Label>
                  <Input
                    value={newTemplate.subject}
                    onChange={(e) => setNewTemplate({ ...newTemplate, subject: e.target.value })}
                    placeholder="Welcome to sGHS!"
                    disabled={isSubmitting}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Description (Optional)</Label>
                  <Textarea
                    value={newTemplate.description}
                    onChange={(e) => setNewTemplate({ ...newTemplate, description: e.target.value })}
                    placeholder="Describe what this template is used for"
                    disabled={isSubmitting}
                    className="w-full"
                    rows={2}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>HTML Content *</Label>
                  <Textarea
                    value={newTemplate.content}
                    onChange={(e) => setNewTemplate({ ...newTemplate, content: e.target.value })}
                    placeholder="<!DOCTYPE html>..."
                    disabled={isSubmitting}
                    className="w-full font-mono text-sm"
                    rows={10}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={newTemplate.isEnabled}
                    onCheckedChange={(checked) => setNewTemplate({ ...newTemplate, isEnabled: checked })}
                    disabled={isSubmitting}
                  />
                  <Label>Enabled</Label>
                </div>
                <Button onClick={handleCreateTemplate} disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Create Template
                </Button>
              </div>
            </div>
          )}

          {filteredTemplates.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              {filterType === "all"
                ? "No templates found. Click 'Create Template' to get started."
                : "No templates match the selected filter."}
            </div>
          ) : (
            <Accordion type="multiple" value={expandedTemplates} onValueChange={setExpandedTemplates} className="space-y-3">
              {filteredTemplates.map((template) => {
                const isPreviewing = previewTemplates.has(template.id);
                const edited = editingTemplates.get(template.id) || template;
                const templateTypeLabel = template.templateType
                  ? TEMPLATE_TYPES.find((t) => t.value === template.templateType)?.label || template.templateType
                  : "Custom";

                return (
                  <AccordionItem key={template.id} value={template.id} className="border rounded-lg px-4">
                    <div className="flex items-center justify-between py-4">
                      <div className="flex items-center gap-3 flex-1">
                        <AccordionTrigger className="hover:no-underline [&>svg]:ml-0 flex-1 justify-start">
                          <div className="flex items-center gap-2">
                            <div className="text-left">
                              <div className="font-medium">{template.title}</div>
                              <div className="text-xs text-muted-foreground">
                                {templateTypeLabel} • {template.subject}
                              </div>
                            </div>
                          </div>
                        </AccordionTrigger>
                        {template.templateType && <Badge variant="outline">{templateTypeLabel}</Badge>}
                        <Badge variant={template.isEnabled ? "default" : "secondary"}>
                          {template.isEnabled ? "Enabled" : "Disabled"}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={template.isEnabled}
                          onCheckedChange={() => handleToggleEnabled(template)}
                          disabled={isSubmitting}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => togglePreview(template.id)}
                          disabled={isSubmitting}
                        >
                          <Eye className="size-4" />
                        </Button>
                        <AlertDialog open={openDeleteDialog === template.id} onOpenChange={(open) => {
                          if (!open && !isDeleting) {
                            setOpenDeleteDialog(null);
                          }
                        }}>
                          <AlertDialogTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              disabled={isSubmitting}
                              onClick={() => setOpenDeleteDialog(template.id)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Template</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete "{template.title}"? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel 
                                disabled={isDeleting}
                                onClick={() => setOpenDeleteDialog(null)}
                              >
                                Cancel
                              </AlertDialogCancel>
                              <AlertDialogAction
                                onClick={(e) => {
                                  e.preventDefault();
                                  handleDeleteTemplate(template.id, template.title);
                                }}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                disabled={isDeleting}
                              >
                                {isDeleting ? (
                                  <>
                                    <Loader2 className="mr-2 size-4 animate-spin" />
                                    Deleting...
                                  </>
                                ) : (
                                  "Delete"
                                )}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                    <AccordionContent className="pt-0 pb-4">
                        <div className="space-y-4 border-t pt-4">
                          {isPreviewing ? (
                            <div className="rounded-lg border p-4 bg-muted/50 min-h-[400px]">
                              <div className="flex items-center justify-between mb-4">
                                <h4 className="font-medium">Preview</h4>
                                <Button variant="ghost" size="sm" onClick={() => togglePreview(template.id)}>
                                  <X className="size-4" />
                                </Button>
                              </div>
                              <div
                                dangerouslySetInnerHTML={{
                                  __html: edited.content || "<p>No content</p>",
                                }}
                                className="prose prose-sm max-w-none"
                              />
                            </div>
                          ) : (
                            <>
                              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                  <Label>Title</Label>
                                  <Input
                                    value={edited.title || ""}
                                    onChange={(e) => handleTemplateChange(template.id, "title", e.target.value)}
                                    disabled={isSubmitting}
                                    className="w-full"
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>Template Type</Label>
                                  <Select
                                    value={edited.templateType || "none"}
                                    onValueChange={(value) =>
                                      handleTemplateChange(template.id, "templateType", value === "none" ? null : value)
                                    }
                                    disabled={isSubmitting}
                                  >
                                    <SelectTrigger className="w-full">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="none">None (Custom Template)</SelectItem>
                                      {TEMPLATE_TYPES.map((type) => (
                                        <SelectItem key={type.value} value={type.value}>
                                          {type.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2 sm:col-span-2">
                                  <Label>Subject</Label>
                                  <Input
                                    value={edited.subject || ""}
                                    onChange={(e) => handleTemplateChange(template.id, "subject", e.target.value)}
                                    disabled={isSubmitting}
                                    className="w-full"
                                  />
                                </div>
                                <div className="space-y-2 sm:col-span-2">
                                  <Label>Description</Label>
                                  <Textarea
                                    value={edited.description || ""}
                                    onChange={(e) => handleTemplateChange(template.id, "description", e.target.value || null)}
                                    disabled={isSubmitting}
                                    className="w-full"
                                    rows={2}
                                  />
                                </div>
                                <div className="space-y-2 sm:col-span-2">
                                  <Label>HTML Content</Label>
                                  <Textarea
                                    value={edited.content || ""}
                                    onChange={(e) => handleTemplateChange(template.id, "content", e.target.value)}
                                    disabled={isSubmitting}
                                    className="w-full font-mono text-sm"
                                    rows={15}
                                  />
                                </div>
                              </div>
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="outline"
                                  onClick={() => {
                                    const newEditing = new Map(editingTemplates);
                                    newEditing.delete(template.id);
                                    setEditingTemplates(newEditing);
                                  }}
                                  disabled={isSubmitting}
                                >
                                  Cancel
                                </Button>
                                <Button onClick={() => handleSaveTemplate(template.id)} disabled={isSubmitting}>
                                  {isSaving ? (
                                    <>
                                      <Loader2 className="mr-2 size-4 animate-spin" />
                                      Saving...
                                    </>
                                  ) : (
                                    <>
                                      <Save className="mr-2 size-4" />
                                      Save Changes
                                    </>
                                  )}
                                </Button>
                              </div>
                            </>
                          )}
                        </div>
                      </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
