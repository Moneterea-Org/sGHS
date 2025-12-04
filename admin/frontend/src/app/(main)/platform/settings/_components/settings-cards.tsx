"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Shield,
  Settings,
  Mail,
  Wallet,
  UserCheck,
  Lock,
  Gauge,
  Wrench,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface SettingsCard {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{
    className?: string;
  }>;
  href: string;
  badge?: string;
  badgeVariant?: "default" | "secondary" | "destructive" | "outline";
  isNew?: boolean;
  isComingSoon?: boolean;
  isDisabled?: boolean;
  count?: number; // Number of settings in this category
}

const settingsCards: SettingsCard[] = [
  {
    id: "security",
    title: "Security & Authentication",
    description:
      "Configure JWT tokens, password policies, MFA requirements, and encryption keys. Backend integration pending.",
    icon: Shield,
    href: "/platform/settings/security",
    badge: "Coming Soon",
    badgeVariant: "default",
    count: 15,
    isComingSoon: false,
    isDisabled: false,
  },
  {
    id: "application",
    title: "Application Configuration",
    description:
      "Manage server settings, CORS configuration, API prefix, validation rules, and cookie settings. Backend integration pending.",
    icon: Settings,
    href: "/platform/settings/application",
    badge: "Coming Soon",
    badgeVariant: "default",
    count: 10,
    isComingSoon: false,
    isDisabled: false,
  },
  {
    id: "email",
    title: "Email & Communication",
    description:
      "Configure email provider settings, templates, sender addresses, and communication preferences. Backend integration pending.",
    icon: Mail,
    href: "/platform/settings/email",
    badge: "Coming Soon",
    badgeVariant: "default",
    count: 5,
    isComingSoon: false,
    isDisabled: false,
  },
  {
    id: "blockchain",
    title: "Blockchain & Wallet",
    description:
      "Manage smart contract addresses, token configurations, chain settings, and wallet integrations. Backend integration pending.",
    icon: Wallet,
    href: "/platform/settings/blockchain",
    badge: "Coming Soon",
    badgeVariant: "default",
    count: 15,
    isComingSoon: false,
    isDisabled: false,
  },
  {
    id: "kyc",
    title: "KYC/AML Integration",
    description:
      "Configure KYC provider settings, verification thresholds, document checks, and AML screening. Backend integration pending.",
    icon: UserCheck,
    href: "/platform/settings/kyc",
    badge: "Coming Soon",
    badgeVariant: "default",
    count: 5,
    isComingSoon: false,
    isDisabled: false,
  },
  {
    id: "session",
    title: "Session & Access Control",
    description:
      "Manage session timeouts, access policies, IP restrictions and concurrent session limits. Backend integration pending.",
    icon: Lock,
    href: "/platform/settings/session",
    badge: "Coming Soon",
    badgeVariant: "default",
    count: 10,
    isComingSoon: false,
    isDisabled: false,
  },
  {
    id: "rate-limiting",
    title: "Rate Limiting & Validation",
    description:
      "Configure API rate limits, request validation rules, file upload limits, and query depth restrictions. Backend integration pending.",
    icon: Gauge,
    href: "/platform/settings/rate-limiting",
    badge: "Coming Soon",
    badgeVariant: "default",
    count: 5,
    isComingSoon: false,
    isDisabled: false,
  },
  {
    id: "system",
    title: "System & Maintenance",
    description:
      "Manage audit logging, cleanup jobs, data retention policies, and system maintenance settings. Backend integration pending.",
    icon: Wrench,
    href: "/platform/settings/system",
    badge: "Coming Soon",
    badgeVariant: "default",
    count: 5,
    isComingSoon: false,
    isDisabled: false,
  },
];
interface SettingsCardsProps {
  className?: string;
}
export function SettingsCards({
  className
}: SettingsCardsProps) {
  return <div className={cn("grid gap-4 md:grid-cols-2 lg:grid-cols-3", className)}>
      {settingsCards.map(card => {
      const isDisabled = card.isDisabled;
      const isComingSoon = card.isComingSoon;
      const isClickable = !isDisabled && !isComingSoon;
      const cardElement = <Card className={cn("group relative overflow-hidden transition-all duration-300 border-border/50", isDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:shadow-lg hover:scale-[1.02] hover:border-border")}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-lg transition-colors",
                      isDisabled
                        ? "bg-muted/50 text-muted-foreground"
                        : "bg-primary/10 text-primary group-hover:bg-primary/20"
                    )}
                  >
                    <card.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <CardTitle
                      className={cn(
                        "text-base font-semibold transition-colors",
                        isDisabled
                          ? "text-muted-foreground"
                          : "group-hover:text-primary"
                      )}
                    >
                      {card.title}
                    </CardTitle>
                    {card.count && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {card.count} settings
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {card.badge && (
                    <Badge
                      variant={card.badgeVariant || "default"}
                      className="text-xs"
                    >
                      {card.badge}
                    </Badge>
                  )}
                  {!isDisabled && (
                    <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <p
                className={cn(
                  "text-sm leading-relaxed",
                  isDisabled
                    ? "text-muted-foreground/70"
                    : "text-muted-foreground"
                )}
              >
                {card.description}
              </p>
            </CardContent>
            
            {/* Hover effect overlay - only for non-disabled cards */}
            {!isDisabled && <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />}
          </Card>;

      // Render as Link only if clickable
      if (isClickable) {
        return <Link key={card.id} href={card.href}>
              {cardElement}
            </Link>;
      }

      // Render as non-clickable div (disabled or coming soon)
      return <div key={card.id} className="relative">
            {cardElement}
          </div>;
    })}
    </div>;
}