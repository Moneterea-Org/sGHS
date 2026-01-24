"use client";

import { useEffect, useState } from "react";
import { Building2, Plus, X } from "lucide-react";
import { useSupportedBanks } from "@/hooks/use-supported-banks";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAddSupportedBanks } from "@/hooks/use-payment-account-actions";

interface AddBankDialogProps {
  trigger: React.ReactNode;
}

export function AddBankDialog({ trigger }: AddBankDialogProps) {
  const [open, setOpen] = useState(false);
  const [banks, setBanks] = useState<string[]>([""]);

  const addBanks = useAddSupportedBanks();
  const { data: supportedBanks, isLoading: banksLoading, error: banksError } = useSupportedBanks();

  useEffect(() => {
    if (!open) {
      // Reset form when dialog closes
      setBanks([""]);
    }
  }, [open]);

  const handleAddBankField = () => {
    setBanks([...banks, ""]);
  };

  const handleRemoveBankField = (index: number) => {
    if (banks.length > 1) {
      setBanks(banks.filter((_, i) => i !== index));
    }
  };

  const handleBankChange = (index: number, value: string) => {
    const updated = [...banks];
    updated[index] = value;
    setBanks(updated);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Support comma-separated input across all bank fields by flattening tokens
    const tokens = banks.flatMap((b) => b.split(",").map((t) => t.trim())).filter((t) => t.length > 0);
    // Deduplicate to avoid duplicate upserts
    const uniqueBanks = Array.from(new Set(tokens.map((t) => t.trim()))).filter((t) => t.length > 0);
    if (uniqueBanks.length === 0) return;

    addBanks.mutate(uniqueBanks, {
      onSuccess: () => {
        setOpen(false);
      },
    });
  };

  const isSubmitting = addBanks.isPending;
  const validBanks = banks.filter((bank) => bank.trim().length > 0);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Supported Banks</DialogTitle>
          <DialogDescription>
            Add one or more banks to the supported banks list. These banks will be available when creating new bank
            accounts.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3">
            <Label>Bank Names</Label>
            <div className="text-sm text-muted-foreground mb-2">
              You can enter multiple banks separated by commas. You can paste a comma-separated list in any field; duplicates are de-duplicated on submit.
            </div>
            {banks.map((bank, index) => (
              <div key={index} className="flex items-center gap-2">
                <div className="flex items-center gap-2 flex-1">
                  <Building2 className="text-muted-foreground size-4 shrink-0" />
                  <Input
                    value={bank}
                    onChange={(event) => handleBankChange(index, event.target.value)}
                    placeholder="e.g., Access Bank, GCB Bank, Ecobank Ghana"
                    disabled={isSubmitting}
                    className="flex-1"
                  />
                </div>
                {banks.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveBankField(index)}
                    disabled={isSubmitting}
                    className="shrink-0"
                  >
                    <X className="size-4" />
                    <span className="sr-only">Remove bank</span>
                  </Button>
                )}
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddBankField}
              disabled={isSubmitting}
              className="w-full"
            >
              <Plus className="mr-2 size-4" />
              Add Another Bank
            </Button>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || validBanks.length === 0}>
              {isSubmitting ? "Adding..." : `Add ${validBanks.length} Bank${validBanks.length !== 1 ? "s" : ""}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
