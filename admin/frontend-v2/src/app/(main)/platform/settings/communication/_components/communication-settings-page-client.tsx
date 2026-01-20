"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mail, Settings, Palette, FileText, UserCog } from "lucide-react";

import { ProvidersTab } from "./providers-tab";
import { AssignmentTab } from "./assignment-tab";
import { BrandingTab } from "./branding-tab";
import { EmailTemplatesTab } from "./email-templates-tab";
import { PreferencesTab } from "./preferences-tab";

export function CommunicationSettingsPageClient() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Communication Settings</h1>
        <p className="text-muted-foreground">
          Configure communication settings for the platform, including email provider settings, templates, sender addresses, and communication preferences.
        </p>
      </div>

      <Tabs defaultValue="providers" className="w-full">
        <TabsList className="inline-flex w-full overflow-x-auto">
          <TabsTrigger value="providers" className="flex items-center gap-2 whitespace-nowrap">
            <Mail className="size-4" />
            <span>Providers</span>
          </TabsTrigger>
          <TabsTrigger value="assignment" className="flex items-center gap-2 whitespace-nowrap">
            <UserCog className="size-4" />
            <span>Assignment</span>
          </TabsTrigger>
          <TabsTrigger value="branding" className="flex items-center gap-2 whitespace-nowrap">
            <Palette className="size-4" />
            <span>Branding</span>
          </TabsTrigger>
          <TabsTrigger value="templates" className="flex items-center gap-2 whitespace-nowrap">
            <FileText className="size-4" />
            <span>Email Templates</span>
          </TabsTrigger>
          <TabsTrigger value="preferences" className="flex items-center gap-2 whitespace-nowrap">
            <Settings className="size-4" />
            <span>Preferences</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="providers" className="mt-6">
          <ProvidersTab />
        </TabsContent>

        <TabsContent value="assignment" className="mt-6">
          <AssignmentTab />
        </TabsContent>

        <TabsContent value="branding" className="mt-6">
          <BrandingTab />
        </TabsContent>

        <TabsContent value="templates" className="mt-6">
          <EmailTemplatesTab />
        </TabsContent>

        <TabsContent value="preferences" className="mt-6">
          <PreferencesTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

