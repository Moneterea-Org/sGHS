"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Loader2, Plus, Trash2, ChevronDown, ChevronUp, Save, X } from "lucide-react";
import { useBlockchainSettings, useUpdateBlockchainSettings } from "@/hooks/use-blockchain-settings";
import { toast } from "sonner";
import { ErrorHandler } from "@/lib/errors/handler";
import type { ChainConfig, BlockchainSettingsResponse } from "@/lib/api/blockchain-settings";

interface ChainsTabProps {
  initialData?: BlockchainSettingsResponse;
}

export function ChainsTab({ initialData }: ChainsTabProps) {
  const { data: settings, isLoading, error } = useBlockchainSettings(initialData);
  const updateSettings = useUpdateBlockchainSettings();

  const [expandedChains, setExpandedChains] = useState<Set<string>>(new Set());
  const [editingChains, setEditingChains] = useState<Map<string, Partial<ChainConfig>>>(new Map());
  const [showAddForm, setShowAddForm] = useState(false);
  const [newChain, setNewChain] = useState<Partial<ChainConfig>>({
    chainId: "",
    chainIdHex: "",
    name: "",
    shortName: "",
    rpcUrl: "",
    rpcUrls: [],
    nativeCurrency: {
      name: "Ether",
      symbol: "ETH",
      decimals: 18,
    },
    blockExplorer: "",
    blockExplorerApi: "",
    isTestnet: false,
    isActive: true,
  });
  const [newRpcUrls, setNewRpcUrls] = useState<Map<string, string>>(new Map());
  const [openDeleteDialog, setOpenDeleteDialog] = useState<string | null>(null);
  const [togglingChainId, setTogglingChainId] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      const editingMap = new Map<string, Partial<ChainConfig>>();
      settings.chains.forEach((chain) => {
        if (chain.id) {
          editingMap.set(chain.id, { ...chain });
        }
      });
      setEditingChains(editingMap);
    }
  }, [settings]);

  const toggleChainExpanded = (chainId: string) => {
    const newExpanded = new Set(expandedChains);
    if (newExpanded.has(chainId)) {
      newExpanded.delete(chainId);
    } else {
      newExpanded.add(chainId);
    }
    setExpandedChains(newExpanded);
  };

  const handleChainChange = (chainId: string, field: keyof ChainConfig, value: any) => {
    const newEditing = new Map(editingChains);
    const current = newEditing.get(chainId) || settings?.chains.find((c) => c.id === chainId) || {};
    newEditing.set(chainId, { ...current, [field]: value });
    setEditingChains(newEditing);
  };

  const handleNativeCurrencyChange = (chainId: string, field: "name" | "symbol" | "decimals", value: string | number) => {
    const newEditing = new Map(editingChains);
    const current = newEditing.get(chainId) || settings?.chains.find((c) => c.id === chainId) || {};
    const nativeCurrency = current.nativeCurrency || { name: "Ether", symbol: "ETH", decimals: 18 };
    newEditing.set(chainId, {
      ...current,
      nativeCurrency: { ...nativeCurrency, [field]: value },
    });
    setEditingChains(newEditing);
  };

  const handleAddRpcUrl = (chainId: string, rpcUrl: string) => {
    if (!rpcUrl.trim()) return;
    const newEditing = new Map(editingChains);
    const current = newEditing.get(chainId) || settings?.chains.find((c) => c.id === chainId) || {};
    const rpcUrls = current.rpcUrls || [];
    if (!rpcUrls.includes(rpcUrl.trim())) {
      newEditing.set(chainId, {
        ...current,
        rpcUrls: [...rpcUrls, rpcUrl.trim()],
      });
      setEditingChains(newEditing);
    }
  };

  const handleRemoveRpcUrl = (chainId: string, rpcUrlToRemove: string) => {
    const newEditing = new Map(editingChains);
    const current = newEditing.get(chainId) || settings?.chains.find((c) => c.id === chainId) || {};
    const rpcUrls = (current.rpcUrls || []).filter((url) => url !== rpcUrlToRemove);
    newEditing.set(chainId, {
      ...current,
      rpcUrls,
    });
    setEditingChains(newEditing);
  };

  const handleSaveChain = (chainId: string) => {
    const edited = editingChains.get(chainId);
    if (!edited) return;

    const updatedChains = settings?.chains.map((c) => (c.id === chainId ? { ...c, ...edited } : c)) || [];
    updateSettings.mutate(
      {
        chains: updatedChains,
      },
      {
        onSuccess: () => {
          const newEditing = new Map(editingChains);
          newEditing.delete(chainId);
          setEditingChains(newEditing);
        },
      },
    );
  };

  const handleAddChain = () => {
    if (!newChain.chainId || !newChain.chainIdHex || !newChain.name || !newChain.shortName || !newChain.rpcUrl) {
      toast.error("Please fill in all required fields");
      return;
    }

    // Validate chain ID hex format
    if (!/^0x[a-fA-F0-9]+$/.test(newChain.chainIdHex)) {
      toast.error("Invalid chain ID hex format. Must start with 0x followed by hex characters.");
      return;
    }

    const chainToAdd: ChainConfig = {
      chainId: newChain.chainId,
      chainIdHex: newChain.chainIdHex,
      name: newChain.name,
      shortName: newChain.shortName,
      rpcUrl: newChain.rpcUrl,
      rpcUrls: newChain.rpcUrls || [],
      nativeCurrency: newChain.nativeCurrency || {
        name: "Ether",
        symbol: "ETH",
        decimals: 18,
      },
      blockExplorer: newChain.blockExplorer || "",
      blockExplorerApi: newChain.blockExplorerApi,
      isTestnet: newChain.isTestnet ?? false,
      isActive: newChain.isActive ?? true,
      gasPrice: newChain.gasPrice,
    };

    const updatedChains = [...(settings?.chains || []), chainToAdd];
    updateSettings.mutate(
      {
        chains: updatedChains,
      },
      {
        onSuccess: () => {
          setShowAddForm(false);
          setNewChain({
            chainId: "",
            chainIdHex: "",
            name: "",
            shortName: "",
            rpcUrl: "",
            rpcUrls: [],
            nativeCurrency: {
              name: "Ether",
              symbol: "ETH",
              decimals: 18,
            },
            blockExplorer: "",
            blockExplorerApi: "",
            isTestnet: false,
            isActive: true,
          });
          setNewRpcUrls(new Map());
        },
      },
    );
  };

  const handleDeleteChain = (chainId: string) => {
    const updatedChains = settings?.chains.filter((c) => c.id !== chainId) || [];
    updateSettings.mutate(
      {
        chains: updatedChains,
      },
      {
        onSuccess: () => {
          setOpenDeleteDialog(null);
          setExpandedChains((prev) => {
            const newSet = new Set(prev);
            newSet.delete(chainId);
            return newSet;
          });
        },
      },
    );
  };

  const handleToggleActive = (chain: ChainConfig) => {
    if (!chain.id) return;

    setTogglingChainId(chain.id);
    const updatedChains = settings?.chains.map((c) => (c.id === chain.id ? { ...c, isActive: !c.isActive } : c)) || [];
    updateSettings.mutate(
      {
        chains: updatedChains,
      },
      {
        onSuccess: () => {
          setTogglingChainId(null);
        },
        onError: () => {
          setTogglingChainId(null);
        },
      },
    );
  };

  const isSubmitting = updateSettings.isPending;
  const isDeleting = updateSettings.isPending;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Chains</h2>
          <p className="text-muted-foreground text-sm">Manage blockchain network configurations.</p>
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </CardHeader>
          <CardContent className="space-y-6">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Chains</h2>
          <p className="text-muted-foreground text-sm">Manage blockchain network configurations.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Unable to load chains. Please try again.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Chain Configuration</h2>
        <p className="text-muted-foreground text-sm">Configure blockchain network settings, RPC endpoints, and gas prices.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Chain Management</CardTitle>
              <CardDescription>Configure blockchain network settings, RPC endpoints, and gas prices.</CardDescription>
            </div>
            <Button onClick={() => setShowAddForm(!showAddForm)} variant="outline" size="sm" disabled={isSubmitting}>
              <Plus className="mr-2 size-4" />
              Add Chain
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {showAddForm && (
            <div className="rounded-lg border p-6 space-y-4 bg-muted/50">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-lg">Add New Chain</h3>
                <Button variant="ghost" size="sm" onClick={() => setShowAddForm(false)} disabled={isSubmitting}>
                  <X className="size-4" />
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Chain Name *</Label>
                  <Input
                    value={newChain.name || ""}
                    onChange={(e) => setNewChain({ ...newChain, name: e.target.value })}
                    placeholder="Arbitrum Sepolia"
                    disabled={isSubmitting}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Short Name *</Label>
                  <Input
                    value={newChain.shortName || ""}
                    onChange={(e) => setNewChain({ ...newChain, shortName: e.target.value })}
                    placeholder="arb-sepolia"
                    disabled={isSubmitting}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Chain ID *</Label>
                  <Input
                    value={newChain.chainId || ""}
                    onChange={(e) => setNewChain({ ...newChain, chainId: e.target.value })}
                    placeholder="421614"
                    disabled={isSubmitting}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Chain ID Hex *</Label>
                  <Input
                    value={newChain.chainIdHex || ""}
                    onChange={(e) => setNewChain({ ...newChain, chainIdHex: e.target.value })}
                    placeholder="0x66eee"
                    disabled={isSubmitting}
                    className="w-full font-mono"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>RPC URL *</Label>
                  <Input
                    value={newChain.rpcUrl || ""}
                    onChange={(e) => setNewChain({ ...newChain, rpcUrl: e.target.value })}
                    placeholder="https://sepolia-rollup.arbitrum.io/rpc"
                    disabled={isSubmitting}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Native Currency Name</Label>
                  <Input
                    value={newChain.nativeCurrency?.name || "Ether"}
                    onChange={(e) =>
                      setNewChain({
                        ...newChain,
                        nativeCurrency: { ...(newChain.nativeCurrency || { name: "Ether", symbol: "ETH", decimals: 18 }), name: e.target.value },
                      })
                    }
                    placeholder="Ether"
                    disabled={isSubmitting}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Native Currency Symbol</Label>
                  <Input
                    value={newChain.nativeCurrency?.symbol || "ETH"}
                    onChange={(e) =>
                      setNewChain({
                        ...newChain,
                        nativeCurrency: { ...(newChain.nativeCurrency || { name: "Ether", symbol: "ETH", decimals: 18 }), symbol: e.target.value },
                      })
                    }
                    placeholder="ETH"
                    disabled={isSubmitting}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Native Currency Decimals</Label>
                  <Input
                    type="number"
                    min="0"
                    max="18"
                    value={newChain.nativeCurrency?.decimals || 18}
                    onChange={(e) =>
                      setNewChain({
                        ...newChain,
                        nativeCurrency: {
                          ...(newChain.nativeCurrency || { name: "Ether", symbol: "ETH", decimals: 18 }),
                          decimals: parseInt(e.target.value) || 18,
                        },
                      })
                    }
                    placeholder="18"
                    disabled={isSubmitting}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Block Explorer URL</Label>
                  <Input
                    value={newChain.blockExplorer || ""}
                    onChange={(e) => setNewChain({ ...newChain, blockExplorer: e.target.value })}
                    placeholder="https://sepolia.arbiscan.io"
                    disabled={isSubmitting}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Block Explorer API URL (Optional)</Label>
                  <Input
                    value={newChain.blockExplorerApi || ""}
                    onChange={(e) => setNewChain({ ...newChain, blockExplorerApi: e.target.value })}
                    placeholder="https://api.polygonscan.com/api"
                    disabled={isSubmitting}
                    className="w-full"
                  />
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={newChain.isTestnet ?? false}
                    onCheckedChange={(checked) => setNewChain({ ...newChain, isTestnet: checked })}
                    disabled={isSubmitting}
                  />
                  <Label>Testnet</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={newChain.isActive ?? true}
                    onCheckedChange={(checked) => setNewChain({ ...newChain, isActive: checked })}
                    disabled={isSubmitting}
                  />
                  <Label>Active</Label>
                </div>
              </div>
              <div className="flex justify-end">
                <Button onClick={handleAddChain} disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Add Chain
                </Button>
              </div>
            </div>
          )}

          {settings?.chains.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              No chains configured. Click "Add Chain" to get started.
            </div>
          ) : (
            <div className="space-y-3">
              {settings?.chains.map((chain) => {
                const isExpanded = expandedChains.has(chain.id || "");
                const edited = editingChains.get(chain.id || "") || chain;

                return (
                  <div key={chain.id} className="rounded-lg border">
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-3 flex-1">
                        <button
                          onClick={() => toggleChainExpanded(chain.id || "")}
                          className="flex items-center gap-2 hover:text-primary transition-colors"
                          disabled={isSubmitting}
                        >
                          {isExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                          <div className="text-left">
                            <div className="font-medium">{chain.name}</div>
                            <div className="text-xs text-muted-foreground">
                              Chain ID: {chain.chainId} • {chain.isTestnet ? "Testnet" : "Mainnet"}
                            </div>
                          </div>
                        </button>
                        {chain.isTestnet && <Badge variant="outline">Testnet</Badge>}
                        <Badge variant={chain.isActive ? "default" : "secondary"}>
                          {chain.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={chain.isActive}
                            onCheckedChange={() => handleToggleActive(chain)}
                            disabled={isSubmitting || togglingChainId === chain.id}
                          />
                          {togglingChainId === chain.id && (
                            <Loader2 className="size-4 animate-spin text-muted-foreground" />
                          )}
                        </div>
                        <AlertDialog open={openDeleteDialog === chain.id} onOpenChange={(open) => {
                          if (!open && !isDeleting) {
                            setOpenDeleteDialog(null);
                          }
                        }}>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isSubmitting}
                              onClick={() => setOpenDeleteDialog(chain.id || null)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Chain</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete the chain "{chain.name}"? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel disabled={isDeleting} onClick={() => setOpenDeleteDialog(null)}>
                                Cancel
                              </AlertDialogCancel>
                              <AlertDialogAction
                                onClick={(e) => {
                                  e.preventDefault();
                                  handleDeleteChain(chain.id || "");
                                }}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                disabled={isDeleting}
                              >
                                {isDeleting ? (
                                  <>
                                    <Loader2 className="mr-2 size-4 animate-spin" />
                                    Deleting...
                                  </>
                                ) : (
                                  "Delete"
                                )}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                    {isExpanded && (
                      <div className="border-t p-4 space-y-4 bg-muted/30">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <Label>Chain ID</Label>
                            <Input
                              value={edited.chainId || ""}
                              onChange={(e) => handleChainChange(chain.id || "", "chainId", e.target.value)}
                              disabled={isSubmitting}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Chain ID Hex</Label>
                            <Input
                              value={edited.chainIdHex || ""}
                              onChange={(e) => handleChainChange(chain.id || "", "chainIdHex", e.target.value)}
                              disabled={isSubmitting}
                              className="w-full font-mono"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Chain Name</Label>
                            <Input
                              value={edited.name || ""}
                              onChange={(e) => handleChainChange(chain.id || "", "name", e.target.value)}
                              disabled={isSubmitting}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Short Name</Label>
                            <Input
                              value={edited.shortName || ""}
                              onChange={(e) => handleChainChange(chain.id || "", "shortName", e.target.value)}
                              disabled={isSubmitting}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2 sm:col-span-2">
                            <Label>RPC URL</Label>
                            <Input
                              value={edited.rpcUrl || ""}
                              onChange={(e) => handleChainChange(chain.id || "", "rpcUrl", e.target.value)}
                              disabled={isSubmitting}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2 sm:col-span-2">
                            <Label>Additional RPC URLs</Label>
                            <div className="flex gap-2">
                              <Input
                                value={newRpcUrls.get(chain.id || "") || ""}
                                onChange={(e) => {
                                  const newMap = new Map(newRpcUrls);
                                  newMap.set(chain.id || "", e.target.value);
                                  setNewRpcUrls(newMap);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    const url = newRpcUrls.get(chain.id || "") || "";
                                    if (url.trim()) {
                                      handleAddRpcUrl(chain.id || "", url);
                                      const newMap = new Map(newRpcUrls);
                                      newMap.set(chain.id || "", "");
                                      setNewRpcUrls(newMap);
                                    }
                                  }
                                }}
                                placeholder="https://..."
                                disabled={isSubmitting}
                                className="w-full"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  const url = newRpcUrls.get(chain.id || "") || "";
                                  if (url.trim()) {
                                    handleAddRpcUrl(chain.id || "", url);
                                    const newMap = new Map(newRpcUrls);
                                    newMap.set(chain.id || "", "");
                                    setNewRpcUrls(newMap);
                                  }
                                }}
                                disabled={isSubmitting || !newRpcUrls.get(chain.id || "")?.trim()}
                              >
                                Add RPC URL
                              </Button>
                            </div>
                            {(edited.rpcUrls || []).length > 0 && (
                              <div className="flex flex-wrap gap-2 mt-2">
                                {(edited.rpcUrls || []).map((url, index) => (
                                  <Badge key={index} variant="secondary" className="flex items-center gap-1">
                                    {url}
                                    <button
                                      onClick={() => handleRemoveRpcUrl(chain.id || "", url)}
                                      disabled={isSubmitting}
                                      className="ml-1 hover:text-destructive"
                                    >
                                      <X className="size-3" />
                                    </button>
                                  </Badge>
                                ))}
                              </div>
                            )}
                            <p className="text-xs text-muted-foreground">Additional RPC endpoints for redundancy and failover</p>
                          </div>
                          <div className="space-y-2 sm:col-span-2">
                            <Label>Block Explorer URL</Label>
                            <Input
                              value={edited.blockExplorer || ""}
                              onChange={(e) => handleChainChange(chain.id || "", "blockExplorer", e.target.value)}
                              disabled={isSubmitting}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2 sm:col-span-2">
                            <Label>Block Explorer API URL (Optional)</Label>
                            <Input
                              value={edited.blockExplorerApi || ""}
                              onChange={(e) => handleChainChange(chain.id || "", "blockExplorerApi", e.target.value)}
                              disabled={isSubmitting}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Native Currency Name</Label>
                            <Input
                              value={edited.nativeCurrency?.name || ""}
                              onChange={(e) => handleNativeCurrencyChange(chain.id || "", "name", e.target.value)}
                              disabled={isSubmitting}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Native Currency Symbol</Label>
                            <Input
                              value={edited.nativeCurrency?.symbol || ""}
                              onChange={(e) => handleNativeCurrencyChange(chain.id || "", "symbol", e.target.value)}
                              disabled={isSubmitting}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Native Currency Decimals</Label>
                            <Input
                              type="number"
                              min="0"
                              max="18"
                              value={edited.nativeCurrency?.decimals || 18}
                              onChange={(e) => handleNativeCurrencyChange(chain.id || "", "decimals", parseInt(e.target.value) || 18)}
                              disabled={isSubmitting}
                              className="w-full"
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-6">
                          <div className="flex items-center space-x-2">
                            <Switch
                              checked={edited.isTestnet ?? false}
                              onCheckedChange={(checked) => handleChainChange(chain.id || "", "isTestnet", checked)}
                              disabled={isSubmitting}
                            />
                            <Label>Testnet</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Switch
                              checked={edited.isActive ?? true}
                              onCheckedChange={(checked) => handleChainChange(chain.id || "", "isActive", checked)}
                              disabled={isSubmitting}
                            />
                            <Label>Active</Label>
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            onClick={() => {
                              const newEditing = new Map(editingChains);
                              newEditing.delete(chain.id || "");
                              setEditingChains(newEditing);
                            }}
                            disabled={isSubmitting}
                          >
                            Cancel
                          </Button>
                          <Button onClick={() => handleSaveChain(chain.id || "")} disabled={isSubmitting}>
                            {isSubmitting ? (
                              <>
                                <Loader2 className="mr-2 size-4 animate-spin" />
                                Saving...
                              </>
                            ) : (
                              <>
                                <Save className="mr-2 size-4" />
                                Save Changes
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
