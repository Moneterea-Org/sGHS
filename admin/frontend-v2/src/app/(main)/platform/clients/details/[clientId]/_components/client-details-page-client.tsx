"use client";

import { useMemo } from "react";
import { AlertCircle, BadgeCheck, Clock, Download, FileCheck, ShieldCheck, UserCog } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useActivateClient, useClientDetails, useDeactivateClient } from "@/hooks/use-clients";
import type { ClientListItem } from "@/lib/api/clients";
import { getInitials } from "@/lib/utils";
import { ManageLimitsDialog } from "./manage-limits-dialog";

interface ClientDetailsPageClientProps {
  clientId: string;
}

const formatDate = (value?: string | null) => {
  if (!value) return "-";
  try {
    return new Intl.DateTimeFormat("en-GB", {
      year: "numeric",
      month: "short",
      day: "2-digit",
    }).format(new Date(value));
  } catch {
    return "-";
  }
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "-";
  try {
    const date = new Date(value);
    return `${formatDate(value)} ${date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
  } catch {
    return "-";
  }
};

const getAccountAge = (value?: string | null) => {
  if (!value) return "-";
  const created = new Date(value).getTime();
  if (!Number.isFinite(created)) return "-";
  const diffDays = Math.max(0, Math.floor((Date.now() - created) / (1000 * 60 * 60 * 24)));
  return `${diffDays} days`;
};

const getBalance = (value?: string | null) => value ?? "-";

function ClientDetailsSkeleton() {
  return (
    <div className="@container/main flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-80" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-60 lg:col-span-2" />
        <Skeleton className="h-60" />
      </div>
    </div>
  );
}

function SummaryCard({ client }: { client: ClientListItem }) {
  const verification = client.verificationStatus?.replace(/_/g, " ") ?? "unverified";
  const kyc = client.kycLevel ?? "N/A";

  return (
    <Card>
      <CardContent className="grid gap-6 p-6 md:grid-cols-3">
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">sGHS Wallet</p>
          <div className="text-2xl font-semibold">{getBalance(client.tokenDetails?.balance)} sGHS</div>
          <p className="text-sm text-muted-foreground">
            {client.tokenDetails?.transactionCount ?? 0} transactions
          </p>
        </div>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Compliance</p>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="capitalize">
              {client.complianceInfo?.riskLevel ?? "unknown"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            AML score: {client.complianceInfo?.amlRiskScore ?? "-"}
          </p>
          <p className="text-sm text-muted-foreground">
            Flagged: {client.complianceInfo?.flaggedTransactions ?? 0} transactions
          </p>
        </div>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Account</p>
          <p className="text-sm text-muted-foreground">Created: {formatDate(client.createdAt)}</p>
          <p className="text-sm text-muted-foreground">Last login: {formatDate(client.lastLogin)}</p>
          <p className="text-sm text-muted-foreground">Account age: {getAccountAge(client.createdAt)}</p>
        </div>
      </CardContent>
      <div className="border-t px-6 py-4">
        <div className="flex flex-wrap gap-2">
          <Badge className="capitalize">{verification}</Badge>
          <Badge variant="outline">{kyc} KYC</Badge>
        </div>
      </div>
    </Card>
  );
}

type TimelineItem = {
  id: string;
  title: string;
  timestamp?: string | null;
  meta?: string;
  status?: string;
};

const buildTransactionItems = (client: ClientListItem): TimelineItem[] => {
  const items: TimelineItem[] = [];
  if (client.tokenDetails?.lastTransaction) {
    items.push({
      id: "token-last",
      title: "sGHS transaction",
      timestamp: client.tokenDetails.lastTransaction,
      meta: `${client.tokenDetails.transactionCount ?? 0} total`,
      status: "sGHS",
    });
  }
  if (client.fiatDetails?.lastTransaction) {
    items.push({
      id: "fiat-last",
      title: "Fiat transaction",
      timestamp: client.fiatDetails.lastTransaction,
      meta: `${client.fiatDetails.transactionCount ?? 0} total`,
      status: "Fiat",
    });
  }
  return items;
};

const buildAuditItems = (client: ClientListItem): TimelineItem[] => {
  const items: TimelineItem[] = [
    {
      id: "created",
      title: "Account created",
      timestamp: client.createdAt,
    },
  ];

  if (client.lastLogin) {
    items.push({
      id: "login",
      title: "Last login",
      timestamp: client.lastLogin,
    });
  }

  if (client.updatedAt) {
    items.push({
      id: "updated",
      title: "Profile updated",
      timestamp: client.updatedAt,
    });
  }

  if (client.complianceInfo?.lastComplianceCheck) {
    items.push({
      id: "compliance",
      title: "Compliance check",
      timestamp: client.complianceInfo.lastComplianceCheck,
      meta: `AML score ${client.complianceInfo.amlRiskScore ?? "-"}`,
    });
  }

  return items;
};

function EmptyTabState({ title, description }: { title: string; description: string }) {
  return (
    <Card>
      <CardContent className="py-8 text-sm text-muted-foreground">
        <div className="font-medium text-foreground">{title}</div>
        <p className="mt-2">{description}</p>
      </CardContent>
    </Card>
  );
}

export function ClientDetailsPageClient({ clientId }: ClientDetailsPageClientProps) {
  const { data, error, isLoading } = useClientDetails(clientId);
  const activateClient = useActivateClient(clientId);
  const deactivateClient = useDeactivateClient(clientId);

  const client = data;
  const status = (client?.accountStatus ?? client?.status)?.toLowerCase();
  const isActive = status === "active";

  const subtitle = useMemo(() => {
    if (!client) return "";
    const type = client.clientType ? client.clientType.replace(/_/g, " ") : "Client";
    const location = [client.city, client.country].filter(Boolean).join(", ") || "N/A";
    return `Client ID: ${client.id} • ${type} • ${location}`;
  }, [client]);

  if (isLoading && !client) {
    return <ClientDetailsSkeleton />;
  }

  if (error || !client) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Unable to load client</AlertTitle>
          <AlertDescription>We ran into an error while fetching this client profile.</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="@container/main flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <Avatar className="size-12">
              <AvatarImage src={client.profileImage ?? undefined} alt={`${client.firstName} ${client.lastName}`} />
              <AvatarFallback>{getInitials(`${client.firstName} ${client.lastName}`)}</AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-3xl font-semibold">{client.firstName} {client.lastName}</h1>
              <p className="text-sm text-muted-foreground">{client.email}</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ManageLimitsDialog client={client}>
            <Button variant="outline" size="sm">
              <UserCog className="mr-2 size-4" />
              Manage Limits
            </Button>
          </ManageLimitsDialog>
          <Button variant="outline" size="sm">
            <Download className="mr-2 size-4" />
            Export Data
          </Button>
          {isActive ? (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => deactivateClient.mutate()}
              disabled={deactivateClient.isPending}
            >
              {deactivateClient.isPending ? "Deactivating..." : "Deactivate"}
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => activateClient.mutate()}
              disabled={activateClient.isPending}
            >
              {activateClient.isPending ? "Activating..." : "Activate"}
            </Button>
          )}
        </div>
      </div>

      <SummaryCard client={client} />

      <Tabs defaultValue="overview" className="w-full">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="kyc">KYC Documents</TabsTrigger>
          <TabsTrigger value="audit">Audit Logs</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="support">Support</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6 grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Contact and profile details.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Phone</p>
                <p>{client.phone ?? "-"}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Client Type</p>
                <p className="capitalize">{client.clientType ?? "standard"}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Country</p>
                <p>{client.country ?? "-"}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase text-muted-foreground">City</p>
                <p>{client.city || "-"}</p>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Address</p>
                <p>{client.address || "-"}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Performance Metrics</CardTitle>
              <CardDescription>Quick compliance overview.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Total sGHS</span>
                <span className="font-medium">{getBalance(client.tokenDetails?.balance)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Fiat Balance</span>
                <span className="font-medium">{getBalance(client.fiatDetails?.balance)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Compliance Score</span>
                <span className="font-medium">{client.complianceInfo?.amlRiskScore ?? "-"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Risk Level</span>
                <Badge variant="outline" className="capitalize">
                  {client.complianceInfo?.riskLevel ?? "unknown"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest account events.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Last sGHS Transaction</p>
                <p>{formatDateTime(client.tokenDetails?.lastTransaction)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Last Fiat Transaction</p>
                <p>{formatDateTime(client.fiatDetails?.lastTransaction)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Token Transactions</p>
                <p>{client.tokenDetails?.transactionCount ?? 0}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Fiat Transactions</p>
                <p>{client.fiatDetails?.transactionCount ?? 0}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="mt-6">
          {buildTransactionItems(client).length === 0 ? (
            <EmptyTabState
              title="No recent transactions"
              description="This client does not have any recorded sGHS or fiat activity yet."
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Transaction activity</CardTitle>
                <CardDescription>Latest transaction signals across wallets.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {buildTransactionItems(client).map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <p className="font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(item.timestamp)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">{item.meta}</p>
                      <Badge variant="outline" className="mt-1 text-xs">
                        {item.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="kyc" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>KYC status</CardTitle>
              <CardDescription>Verification and compliance status for this client.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Verification</span>
                <Badge className="capitalize">{client.verificationStatus ?? "unverified"}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">KYC Level</span>
                <Badge variant="outline">{client.kycLevel ?? "N/A"} KYC</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Last compliance check</span>
                <span className="font-medium">{formatDate(client.complianceInfo?.lastComplianceCheck)}</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-dashed p-4 text-xs text-muted-foreground">
                <FileCheck className="size-4" />
                No document uploads available for this client yet.
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit" className="mt-6">
          {buildAuditItems(client).length === 0 ? (
            <EmptyTabState title="No audit events" description="Audit log events will appear here." />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Audit logs</CardTitle>
                <CardDescription>Recent account activity and compliance checks.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {buildAuditItems(client).map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <p className="font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(item.timestamp)}</p>
                    </div>
                    {item.meta && <span className="text-xs text-muted-foreground">{item.meta}</span>}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="security" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Security overview</CardTitle>
              <CardDescription>Account protection details currently available.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">Account Status</p>
                <p className="mt-1 font-medium capitalize">{client.accountStatus ?? client.status ?? "-"}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">Verification</p>
                <p className="mt-1 font-medium capitalize">{client.verificationStatus ?? "-"}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">Risk Level</p>
                <p className="mt-1 font-medium capitalize">{client.complianceInfo?.riskLevel ?? "-"}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">Last Login</p>
                <p className="mt-1 font-medium">{formatDateTime(client.lastLogin)}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="support" className="mt-6">
          <EmptyTabState
            title="No support tickets"
            description="Support conversations will appear here once the client submits a request."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
