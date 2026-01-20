"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, Users } from "lucide-react";

import { SuperAdminPolicy } from "./super-admin-policy";
import { NormalStaffPolicy } from "./normal-staff-policy";

export function SecuritySettingsPageClient() {
  const [activePolicy, setActivePolicy] = useState<"super-admin" | "normal-staff">("super-admin");

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Security & Authentication Settings</h1>
        <p className="text-muted-foreground">
          Configure security policies for Super Admin and Normal Staff, including MFA, IP restrictions, session
          management, password policies, and account lockout settings.
        </p>
      </div>

      <Tabs value={activePolicy} onValueChange={(value) => setActivePolicy(value as typeof activePolicy)} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="super-admin" className="flex items-center gap-2">
            <Shield className="size-4" />
            Super Admin Policy
          </TabsTrigger>
          <TabsTrigger value="normal-staff" className="flex items-center gap-2">
            <Users className="size-4" />
            Normal Staff Policy
          </TabsTrigger>
        </TabsList>

        <TabsContent value="super-admin" className="mt-6">
          <SuperAdminPolicy />
        </TabsContent>

        <TabsContent value="normal-staff" className="mt-6">
          <NormalStaffPolicy />
        </TabsContent>
      </Tabs>
    </div>
  );
}

