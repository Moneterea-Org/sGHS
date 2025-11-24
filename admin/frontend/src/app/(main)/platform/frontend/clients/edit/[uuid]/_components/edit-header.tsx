import Link from "next/link";

import { ArrowLeft, Save, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

interface EditHeaderProps {
  clientDetails: {
    firstName: string;
    lastName: string;
    clientType: string;
    city: string;
    country: string;
  };
  uuid: string;
}

export function EditHeader({ clientDetails, uuid }: EditHeaderProps) {
  return (
    <div className="space-y-4">
      {/* Back Navigation */}
      <div className="flex items-center">
        <Button variant="ghost" size="sm" asChild>
          <Link
            href={`/platform/frontend/clients/details/${uuid}`}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Client Details
          </Link>
        </Button>
      </div>

      {/* Main Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Edit Client</h1>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-sm text-muted-foreground">
            <span className="font-medium">
              {clientDetails.firstName} {clientDetails.lastName}
            </span>
            <span className="hidden sm:inline">•</span>
            <span className="capitalize">
              {clientDetails.clientType.replace("_", " ")}
            </span>
            <span className="hidden sm:inline">•</span>
            <span>
              {clientDetails.city}, {clientDetails.country}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Form
          </Button>
          <Button size="sm" className="flex items-center gap-2">
            <Save className="h-4 w-4" />
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}
