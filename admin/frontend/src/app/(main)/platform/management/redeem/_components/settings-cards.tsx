"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Wallet, Bell, Shield, CreditCard, BookOpen, ChevronRight, Smartphone, Globe, Lock } from "lucide-react";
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
}
const settingsCards: SettingsCard[] = [{
  id: "Fees",
  title: "Fees",
  description: "Manage our fees for redeeming. Fees are charged to the user/client for each redeem transaction.",
  icon: Wallet,
  href: "/platform/management/redeem/fees",
  badge: "Active",
  badgeVariant: "default",
  isComingSoon: false,
  isDisabled: false
},{
  id: "Burn Addresses",
  title: "Burn Addresses",
  description: "Manage our burn addresses for redeeming. These are the addresses that will be used to burn the tokens when redeeming.",
  icon: Wallet,
  href: "/platform/management/redeem/burn-addresses",
  badge: "Active",
  badgeVariant: "default",
  isNew: true,
  isComingSoon: false,
  isDisabled: false
}];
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
                  <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg transition-colors", isDisabled ? "bg-muted/50 text-muted-foreground" : "bg-primary/10 text-primary group-hover:bg-primary/20")}>
                    <card.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className={cn("text-base font-semibold transition-colors", isDisabled ? "text-muted-foreground" : "group-hover:text-primary")}>
                      {card.title}
                    </CardTitle>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {card.badge && <Badge variant={card.badgeVariant || "default"} className="text-xs">
                      {card.badge}
                    </Badge>}
                  {!isDisabled && <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <p className={cn("text-sm leading-relaxed", isDisabled ? "text-muted-foreground/70" : "text-muted-foreground")}>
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