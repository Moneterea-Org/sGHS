"use client";

import { useMemo, useState } from "react";
import { Building2, Search, Trash2 } from "lucide-react";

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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { useSupportedBanks } from "@/hooks/use-supported-banks";
import { useDeleteSupportedBank } from "@/hooks/use-payment-account-actions";
// Trash2 is already imported above; keep single import

interface ViewBanksDialogProps {
  trigger: React.ReactNode;
}

function BanksListSkeleton() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

export function ViewBanksDialog({ trigger }: ViewBanksDialogProps) {
  const { data: banks, isLoading, error } = useSupportedBanks();
  const [searchQuery, setSearchQuery] = useState("");
  const [bankToDelete, setBankToDelete] = useState<{ name: string; value: string } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const deleteBank = useDeleteSupportedBank();

  const filteredBanks = useMemo(() => {
    if (!banks) return [];
    if (!searchQuery.trim()) return banks;

    const query = searchQuery.toLowerCase().trim();
    return banks.filter(
      (bank) =>
        bank.name.toLowerCase().includes(query) || bank.value.toLowerCase().includes(query),
    );
  }, [banks, searchQuery]);

  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Supported Banks</DialogTitle>
          <DialogDescription>
            View all banks that are available when creating new bank accounts.
          </DialogDescription>
        </DialogHeader>
        {!isLoading && !error && banks && banks.length > 0 && (
          <div className="relative">
            <Search className="text-muted-foreground pointer-events-none absolute left-2 top-2.5 size-4" />
            <Input
              placeholder="Search banks..."
              className="pl-8"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>
        )}
        <div className="max-h-[400px] overflow-y-auto">
          {isLoading ? (
            <BanksListSkeleton />
          ) : error ? (
            <Empty className="min-h-[200px]">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Building2 />
                </EmptyMedia>
                <EmptyTitle>Unable to load banks</EmptyTitle>
                <EmptyDescription>We ran into an error while fetching supported banks. Try again.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : !banks || banks.length === 0 ? (
            <Empty className="min-h-[200px]">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Building2 />
                </EmptyMedia>
                <EmptyTitle>No banks added yet</EmptyTitle>
                <EmptyDescription>Add banks to make them available when creating bank accounts.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : filteredBanks.length === 0 ? (
            <Empty className="min-h-[200px]">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Building2 />
                </EmptyMedia>
                <EmptyTitle>No banks found</EmptyTitle>
                <EmptyDescription>
                  No banks match your search query &quot;{searchQuery}&quot;. Try a different search term.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="space-y-2">
              {filteredBanks.map((bank, index) => (
                <div
                  key={bank.value || index}
                  className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <Building2 className="text-primary size-5" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{bank.name}</p>
                    <p className="text-muted-foreground text-xs">{bank.value}</p>
                  </div>
                  <div className="flex-shrink-0">
                    <button
                      type="button"
                      className="rounded bg-destructive/10 hover:bg-destructive/20 p-2"
                      onClick={() => {
                        setBankToDelete({ name: bank.name, value: bank.value });
                        setConfirmOpen(true);
                      }}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <DialogFooter>
          <DialogTrigger asChild>
            <Button variant="outline">Close</Button>
          </DialogTrigger>
        </DialogFooter>
      </DialogContent>
      {/* Delete confirmation dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Supported Bank</DialogTitle>
          </DialogHeader>
          <DialogDescription>
            Are you sure you want to delete the bank "{bankToDelete?.name}" with value "{bankToDelete?.value}"?
          </DialogDescription>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (bankToDelete) {
                  deleteBank.mutate(bankToDelete.value, {
                    onSuccess: () => {
                      setConfirmOpen(false);
                      setBankToDelete(null);
                    },
                  });
                }
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
