"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Archive } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import type { InitiatedRedemption } from "@/lib/api/redemptions";

interface ArchiveRedemptionDialogProps {
  redemption: InitiatedRedemption;
  children: React.ReactNode;
}

export function ArchiveRedemptionDialog({ redemption, children }: ArchiveRedemptionDialogProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  const archiveMutation = useMutation({
    mutationFn: async () => {
      const response = await apiClient.post('/staff/redemptions/archive/manual', {
        redemptionIds: [redemption.id],
        reason: reason.trim() || "Archived via individual redemption action",
      });
      return response.data;
    },
    onSuccess: (result) => {
      toast.success(`Redemption archived successfully`);
      setOpen(false);
      setReason("");
      // Refresh the page to update the list
      window.location.reload();
    },
    onError: (error: any) => {
      toast.error(`Failed to archive redemption: ${error.response?.data?.message || error.message}`);
    },
  });

  const handleArchive = () => {
    if (!reason.trim()) {
      toast.error("Please provide a reason for archiving");
      return;
    }
    archiveMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Archive className="h-5 w-5" />
            Archive Redemption
          </DialogTitle>
          <DialogDescription>
            Archive this initiated redemption. It will be moved out of the active list and marked as archived.
            This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="redemption-id">Redemption ID</Label>
            <div className="p-2 bg-muted rounded font-mono text-sm">
              {redemption.id}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="user">User</Label>
            <div className="p-2 bg-muted rounded text-sm">
              {redemption.user?.email || 'Unknown'}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <div className="p-2 bg-muted rounded text-sm">
              {Number(redemption.cryptoAmount).toFixed(2)} sGHS
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason" className="text-right">
              Reason for archiving <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="reason"
              placeholder="e.g., User abandoned redemption, duplicate request, etc."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="min-h-[80px]"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={archiveMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleArchive}
            disabled={archiveMutation.isPending || !reason.trim()}
            className="flex items-center gap-2"
          >
            {archiveMutation.isPending ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                Archiving...
              </>
            ) : (
              <>
                <Archive className="h-4 w-4" />
                Archive Redemption
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}