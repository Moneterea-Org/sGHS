"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Landmark } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

// Minimal UI to set a default BANK by selecting from available fiat banks via admin API
export function NoDefaultBankPrompt() {
  const [banks, setBanks] = useState<Array<{ id?: string; name?: string; value?: string; provider?: string }>>([]);
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    async function fetchBanks() {
      try {
        const res = await fetch("/api/fiat-accounts/banks");
        if (res.ok) {
          const data = await res.json();
          setBanks(data.map((b: any) => ({ id: b.id ?? b.value ?? b.name, name: b.name, value: b.value, provider: b.provider })));
        } else {
          setBanks([]);
        }
      } catch {
        setBanks([]);
      }
    }
    fetchBanks();
  }, []);

  const setDefault = async () => {
    if (!selectedId) return;
    setLoading(true);
    try {
      const path = `/api/fiat-accounts/${selectedId}/set-default`;
      await fetch(path, { method: 'PATCH' });
      toast.success("Default bank updated");
      queryClient.invalidateQueries({ queryKey: ["fiatAccounts"] });
      setOpen(false);
    } catch {
      toast.error("Failed to set default bank");
    } finally {
      setLoading(false);
    }
  };

  if (!banks.length) return null;

  return (
    <div style={{ display: "inline-block" }}>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>No Default Bank</DialogTitle>
            <DialogDescription>Configure a default BANK account to auto-select for deposits.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <label className="block text-sm font-medium mb-1" htmlFor="default-bank-select">Choose a bank to set as default</label>
            <select
              id="default-bank-select"
              className="w-full border rounded p-2"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              disabled={loading}
            >
              <option value="">Select a bank</option>
              {banks.map((b) => (
                <option key={b.id ?? b.value ?? b.name} value={b.id ?? b.value ?? b.name}>
                  {b.name ?? b.provider}
                </option>
              ))}
            </select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={setDefault} disabled={!selectedId}>
              Set Default Bank
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Landmark className="size-4" />
        <span className="ml-2">Set Default Bank</span>
      </Button>
    </div>
  );
}
