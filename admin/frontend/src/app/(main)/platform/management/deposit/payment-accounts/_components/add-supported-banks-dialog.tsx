"use client";

import React, { useState, useCallback } from "react";
import { Loader2, Plus, X, Building2 } from "lucide-react";
import { toast } from "sonner";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAddSupportedBanks } from "@/hooks/use-payment-accounts";

type AddSupportedBanksDialogProps = {
  isDialogOpen: boolean;
  setIsDialogOpen: (open: boolean) => void;
};

export function AddSupportedBanksDialog({
  isDialogOpen,
  setIsDialogOpen,
}: AddSupportedBanksDialogProps) {
  const [bankInput, setBankInput] = useState("");
  const [banks, setBanks] = useState<string[]>([]);

  const addSupportedBanksMutation = useAddSupportedBanks();

  const resetState = useCallback(() => {
    setBankInput("");
    setBanks([]);
  }, []);

  const parseBanksFromInput = (input: string): string[] => {
    // Split by comma or newline, trim, and filter out empty strings
    return input
      .split(/[,\n]/)
      .map((bank) => bank.trim())
      .filter((bank) => bank.length > 0);
  };

  const handleAddBanks = () => {
    if (!bankInput.trim()) {
      toast.error("Please enter bank names");
      return;
    }

    const parsedBanks = parseBanksFromInput(bankInput);
    
    if (parsedBanks.length === 0) {
      toast.error("No valid bank names found");
      return;
    }

    // Remove duplicates and banks already in the list
    const newBanks = parsedBanks.filter(
      (bank) => !banks.includes(bank)
    );
    
    if (newBanks.length === 0) {
      toast.error("All banks are already in the list");
      return;
    }

    // Add unique banks
    setBanks((prev) => [...prev, ...newBanks]);
    setBankInput("");
    
    if (newBanks.length < parsedBanks.length) {
      toast.info(
        `Added ${newBanks.length} bank(s). ${parsedBanks.length - newBanks.length} duplicate(s) skipped.`
      );
    } else {
      toast.success(`Added ${newBanks.length} bank(s) to the list`);
    }
  };

  const handleRemoveBank = (index: number) => {
    setBanks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if (banks.length === 0) {
      toast.error("Please add at least one bank");
      return;
    }

    addSupportedBanksMutation.mutate(banks, {
      onSuccess: () => {
        toast.success(`Successfully added ${banks.length} bank(s)`);
        setIsDialogOpen(false);
        resetState();
      },
      onError: (err: any) => {
        const errorMessage =
          err?.response?.data?.message ||
          "Failed to add supported banks. Please try again.";
        toast.error(errorMessage);
      },
    });
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      resetState();
    }
    setIsDialogOpen(open);
  };

  return (
    <>
      <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Supported Banks</DialogTitle>
          <DialogDescription>
            Add new banks to the supported banks list. These banks will be
            available for users to select when adding their fiat accounts.
          </DialogDescription>
        </DialogHeader>
        <div className="w-full space-y-5 py-2">
          <div className="w-full flex flex-col space-y-2">
            <Label htmlFor="bankInput">
              Bank Names (comma or line separated)
            </Label>
            <Textarea
              id="bankInput"
              placeholder="Enter bank names separated by commas or new lines. Example:&#10;Access Bank, GCB Bank, Ecobank Ghana&#10;Or paste: Absa Bank Ghana LTD, Access Bank (Ghana) Plc, Agricultural Development Bank Plc..."
              className="min-h-[120px] font-mono text-sm"
              value={bankInput}
              onChange={(e) => setBankInput(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              You can paste multiple banks at once, separated by commas or new lines.
            </p>
            <Button
              type="button"
              variant="secondary"
              onClick={handleAddBanks}
              disabled={!bankInput.trim()}
              className="w-full"
            >
              <Plus className="size-4 mr-2" />
              Add Banks to List
            </Button>
          </div>

          {banks.length > 0 && (
            <div className="w-full flex flex-col space-y-2">
              <Label>Banks to Add ({banks.length})</Label>
              <div className="border rounded-lg p-3 space-y-2 max-h-60 overflow-y-auto">
                {banks.map((bank, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2 bg-muted rounded-md"
                  >
                    <span className="text-sm">{bank}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveBank(index)}
                      className="h-6 w-6 p-0"
                    >
                      <X className="size-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="sm:justify-end gap-2 pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={handleOpenChange.bind(null, false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={
              addSupportedBanksMutation.isPending || banks.length === 0
            }
          >
            {addSupportedBanksMutation.isPending && (
              <Loader2 className="mr-2 size-4 animate-spin" />
            )}
            Add {banks.length > 0 ? `${banks.length} ` : ""}Bank
            {banks.length !== 1 ? "s" : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <Button 
      variant="outline" 
      size="sm" 
      className="gap-1"
      onClick={() => setIsDialogOpen(true)}
    >
      <Building2 className="size-4" />
      <span className="hidden lg:inline">Add Supported Banks</span>
    </Button>
    </>
  );
}

