"use client";

import { useState } from "react";
import Link from "next/link";

import { ArrowLeft, Edit, Download, Settings, TrendingUp, TrendingDown, RotateCcw, CheckCircle, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SetCustomLimitsDialog } from "./set-custom-limits-dialog";
import { TemporaryIncreaseLimitsDialog } from "./temporary-increase-limits-dialog";
import { ReduceLimitsDialog } from "./reduce-limits-dialog";
import { ResetLimitsDialog } from "./reset-limits-dialog";
import { ActivateClientDialog } from "./activate-client-dialog";
import { DeactivateClientDialog } from "./deactivate-client-dialog";
import { ClientDetails } from "@/types/client-details";

function ManageLimitsDropdown({ clientId }: { clientId: string }) {
  const [customLimitsOpen, setCustomLimitsOpen] = useState(false);
  const [tempIncreaseOpen, setTempIncreaseOpen] = useState(false);
  const [reduceOpen, setReduceOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Manage Limits
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onSelect={() => setCustomLimitsOpen(true)}>
            <Settings className="mr-2 h-4 w-4" />
            Set Custom Limits
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setTempIncreaseOpen(true)}>
            <TrendingUp className="mr-2 h-4 w-4" />
            Temporary Increase
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setReduceOpen(true)}>
            <TrendingDown className="mr-2 h-4 w-4" />
            Reduce For Risk
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setResetOpen(true)}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset To Tier Defaults
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <SetCustomLimitsDialog
        clientId={clientId}
        open={customLimitsOpen}
        onOpenChange={setCustomLimitsOpen}
      />
      <TemporaryIncreaseLimitsDialog
        clientId={clientId}
        open={tempIncreaseOpen}
        onOpenChange={setTempIncreaseOpen}
      />
      <ReduceLimitsDialog
        clientId={clientId}
        open={reduceOpen}
        onOpenChange={setReduceOpen}
      />
      <ResetLimitsDialog
        clientId={clientId}
        open={resetOpen}
        onOpenChange={setResetOpen}
      />
    </>
  );
}

interface ClientHeaderProps {
  clientDetails: ClientDetails;
  uuid: string;
}

export function ClientHeader({ clientDetails, uuid }: ClientHeaderProps) {
  const isActive = clientDetails.accountStatus === "active";

  return (
    <div className="space-y-4">
      {/* Back Navigation */}
      <div className="flex items-center">
        <Button variant="ghost" size="sm" asChild>
          <Link
            href="/platform/frontend/clients"
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Clients
          </Link>
        </Button>
      </div>

      {/* Main Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            {clientDetails.firstName} {clientDetails.lastName}
          </h1>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-sm text-muted-foreground">
            <span className="font-medium">Client ID: {uuid}</span>
            <span className="hidden sm:inline">•</span>
            <span className="capitalize">
              {clientDetails.clientType === "standard" ? "Standard" : clientDetails.clientType.replace("_", " ")}
            </span>
            <span className="hidden sm:inline">•</span>
            <span>
              {clientDetails.city || "N/A"}, {clientDetails.country}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link
              href={`/platform/frontend/clients/edit/${uuid}`}
              className="flex items-center gap-2"
            >
              <Edit className="h-4 w-4" />
              Edit Client
            </Link>
          </Button>
          <ManageLimitsDropdown clientId={uuid} />
          {isActive ? (
            <DeactivateClientDialog clientId={uuid}>
              <Button variant="outline" size="sm" className="flex items-center gap-2 text-destructive">
                <XCircle className="h-4 w-4" />
                Deactivate
              </Button>
            </DeactivateClientDialog>
          ) : (
            <ActivateClientDialog clientId={uuid}>
              <Button variant="outline" size="sm" className="flex items-center gap-2 text-green-600">
                <CheckCircle className="h-4 w-4" />
                Activate
              </Button>
            </ActivateClientDialog>
          )}
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export Data
          </Button>
        </div>
      </div>
    </div>
  );
}
