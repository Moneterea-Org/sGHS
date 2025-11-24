"use client";

import { Building2, MapPin, Phone, Globe, Mail } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import banksData from "./banks-data.json";

interface BankDetailsCardProps {
  bankName: string;
}

interface BankData {
  bankName: string;
  address: string;
  phoneNumbers: string[];
  website: string;
  email: string;
}

export function BankDetailsCard({ bankName }: BankDetailsCardProps) {
  // Normalize bank names for better matching (remove common suffixes/prefixes)
  const normalizeBankName = (name: string) => {
    return name
      .toLowerCase()
      .replace(/\s*(plc|limited|ltd|ghana|gh)\s*/gi, "")
      .replace(/\s+/g, " ")
      .trim();
  };

  const normalizedSearchName = normalizeBankName(bankName);

  // Find the bank in the JSON data by matching the name
  const bank = banksData.find((b: BankData) => {
    const normalizedBankName = normalizeBankName(b.bankName);
    return (
      normalizedBankName === normalizedSearchName ||
      normalizedBankName.includes(normalizedSearchName) ||
      normalizedSearchName.includes(normalizedBankName)
    );
  }) as BankData | undefined;

  if (!bank) {
    return null;
  }

  return (
    <Card className="w-80 h-[400px] border-primary/20 bg-gradient-to-br from-primary/5 via-background to-background flex flex-col">
      <CardHeader className="shrink-0">
        <CardTitle className="flex items-center gap-2">
          <Building2 className="size-5 text-primary" />
          {bank.bankName}
        </CardTitle>
        <CardDescription>Bank Information</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 overflow-y-auto flex-1 min-h-0">
        {bank.address && (
          <div className="flex gap-3">
            <MapPin className="size-5 text-muted-foreground shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium">Address</p>
              <p className="text-sm text-muted-foreground">{bank.address}</p>
            </div>
          </div>
        )}

        {bank.phoneNumbers && bank.phoneNumbers.length > 0 && (
          <>
            {bank.address && <Separator />}
            <div className="flex gap-3">
              <Phone className="size-5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">Phone Numbers</p>
                <div className="space-y-1">
                  {bank.phoneNumbers.map((phone, index) => (
                    <a
                      key={index}
                      href={`tel:${phone}`}
                      className="block text-sm text-muted-foreground hover:text-primary transition-colors"
                    >
                      {phone}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {bank.website && (
          <>
            <Separator />
            <div className="flex gap-3">
              <Globe className="size-5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">Website</p>
                <a
                  href={bank.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-muted-foreground hover:text-primary transition-colors break-all"
                >
                  {bank.website}
                </a>
              </div>
            </div>
          </>
        )}

        {bank.email && (
          <>
            <Separator />
            <div className="flex gap-3">
              <Mail className="size-5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">Email</p>
                <a
                  href={`mailto:${bank.email}`}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors break-all"
                >
                  {bank.email}
                </a>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

