"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ShieldCheck,
  Globe,
  MapPin,
  Clock,
  Network,
  Lock,
  UserX,
} from "lucide-react";

import { MfaSettings } from "./mfa-settings";
import { IpRestrictions } from "./ip-restrictions";
import { GeographicRestrictions } from "./geographic-restrictions";
import { SessionManagement } from "./session-management";
import { ProxiesVpn } from "./proxies-vpn";
import { PasswordPolicies } from "./password-policies";
import { AccountLockout } from "./account-lockout";

export function NormalStaffPolicy() {
  return (
    <Tabs defaultValue="mfa" className="w-full">
      <TabsList className="inline-flex w-full overflow-x-auto">
        <TabsTrigger value="mfa" className="flex items-center gap-2 whitespace-nowrap">
          <ShieldCheck className="size-4" />
          <span>MFA</span>
        </TabsTrigger>
        <TabsTrigger value="ip" className="flex items-center gap-2 whitespace-nowrap">
          <Network className="size-4" />
          <span className="hidden sm:inline">IP Restrictions</span>
          <span className="sm:hidden">IP</span>
        </TabsTrigger>
        <TabsTrigger value="geographic" className="flex items-center gap-2 whitespace-nowrap">
          <MapPin className="size-4" />
          <span className="hidden sm:inline">Geographic</span>
          <span className="sm:hidden">Geo</span>
        </TabsTrigger>
        <TabsTrigger value="session" className="flex items-center gap-2 whitespace-nowrap">
          <Clock className="size-4" />
          <span>Session</span>
        </TabsTrigger>
        <TabsTrigger value="proxies" className="flex items-center gap-2 whitespace-nowrap">
          <Globe className="size-4" />
          <span className="hidden sm:inline">Proxies & VPN</span>
          <span className="sm:hidden">VPN</span>
        </TabsTrigger>
        <TabsTrigger value="password" className="flex items-center gap-2 whitespace-nowrap">
          <Lock className="size-4" />
          <span>Password</span>
        </TabsTrigger>
        <TabsTrigger value="lockout" className="flex items-center gap-2 whitespace-nowrap">
          <UserX className="size-4" />
          <span>Lockout</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="mfa" className="mt-6">
        <MfaSettings policyType="normal-staff" />
      </TabsContent>

      <TabsContent value="ip" className="mt-6">
        <IpRestrictions policyType="normal-staff" />
      </TabsContent>

      <TabsContent value="geographic" className="mt-6">
        <GeographicRestrictions policyType="normal-staff" />
      </TabsContent>

      <TabsContent value="session" className="mt-6">
        <SessionManagement policyType="normal-staff" />
      </TabsContent>

      <TabsContent value="proxies" className="mt-6">
        <ProxiesVpn policyType="normal-staff" />
      </TabsContent>

      <TabsContent value="password" className="mt-6">
        <PasswordPolicies policyType="normal-staff" />
      </TabsContent>

      <TabsContent value="lockout" className="mt-6">
        <AccountLockout policyType="normal-staff" />
      </TabsContent>
    </Tabs>
  );
}

