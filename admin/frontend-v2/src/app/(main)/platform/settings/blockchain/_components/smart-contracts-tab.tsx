"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Loader2, Plus, Trash2, ChevronDown, ChevronUp, Save, X } from "lucide-react";
import { useBlockchainSettings, useUpdateBlockchainSettings } from "@/hooks/use-blockchain-settings";
import { toast } from "sonner";
import { ErrorHandler } from "@/lib/errors/handler";
import type { SmartContractAddress, BlockchainSettingsResponse } from "@/lib/api/blockchain-settings";

interface SmartContractsTabProps {
  initialData?: BlockchainSettingsResponse;
}

// Form state type that allows ABI to be a string (for textarea input)
type SmartContractFormState = Omit<Partial<SmartContractAddress>, "abi"> & {
  abi?: unknown[] | Record<string, unknown> | string;
};

export function SmartContractsTab({ initialData }: SmartContractsTabProps) {
  const { data: settings, isLoading, error } = useBlockchainSettings(initialData);
  const updateSettings = useUpdateBlockchainSettings();

  const [expandedContracts, setExpandedContracts] = useState<Set<string>>(new Set());
  const [expandedABI, setExpandedABI] = useState<Set<string>>(new Set());
  const [editingContracts, setEditingContracts] = useState<Map<string, Partial<SmartContractAddress>>>(new Map());
  const [showAddForm, setShowAddForm] = useState(false);
  const [newContract, setNewContract] = useState<SmartContractFormState>({
    chainId: "",
    chainName: "",
    contractAddress: "",
    abi: "",
    isTestnet: false,
    isActive: true,
  });
  const [openDeleteDialog, setOpenDeleteDialog] = useState<string | null>(null);
  const [togglingContractId, setTogglingContractId] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      const editingMap = new Map<string, Partial<SmartContractAddress>>();
      settings.smartContracts.forEach((contract) => {
        if (contract.id) {
          editingMap.set(contract.id, { ...contract });
        }
      });
      setEditingContracts(editingMap);
    }
  }, [settings]);

  const toggleContractExpanded = (contractId: string) => {
    const newExpanded = new Set(expandedContracts);
    if (newExpanded.has(contractId)) {
      newExpanded.delete(contractId);
    } else {
      newExpanded.add(contractId);
    }
    setExpandedContracts(newExpanded);
  };

  const toggleABIExpanded = (contractId: string) => {
    const newExpanded = new Set(expandedABI);
    if (newExpanded.has(contractId)) {
      newExpanded.delete(contractId);
    } else {
      newExpanded.add(contractId);
    }
    setExpandedABI(newExpanded);
  };

  const handleContractChange = (contractId: string, field: keyof SmartContractAddress, value: any) => {
    const newEditing = new Map(editingContracts);
    const current = newEditing.get(contractId) || settings?.smartContracts.find((c) => c.id === contractId) || {};
    newEditing.set(contractId, { ...current, [field]: value });
    setEditingContracts(newEditing);
  };

  const handleSaveContract = (contractId: string) => {
    const edited = editingContracts.get(contractId);
    if (!edited) return;

    const updatedContracts = settings?.smartContracts.map((c) => (c.id === contractId ? { ...c, ...edited } : c)) || [];
    updateSettings.mutate(
      {
        smartContracts: updatedContracts,
      },
      {
        onSuccess: () => {
          const newEditing = new Map(editingContracts);
          newEditing.delete(contractId);
          setEditingContracts(newEditing);
        },
      },
    );
  };

  const handleAddContract = () => {
    if (!newContract.chainId || !newContract.chainName || !newContract.contractAddress) {
      toast.error("Please fill in all required fields");
      return;
    }

    // Validate Ethereum address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(newContract.contractAddress)) {
      toast.error("Invalid Ethereum address format. Must be 0x followed by 40 hex characters.");
      return;
    }

    // Parse ABI if provided as string
    let parsedABI: unknown[] = [];
    if (typeof newContract.abi === "string" && newContract.abi.trim()) {
      try {
        parsedABI = JSON.parse(newContract.abi);
      } catch {
        toast.error("Invalid ABI JSON format");
        return;
      }
    } else if (Array.isArray(newContract.abi)) {
      parsedABI = newContract.abi;
    }

    const contractToAdd: SmartContractAddress = {
      chainId: newContract.chainId,
      chainName: newContract.chainName,
      contractAddress: newContract.contractAddress,
      abi: parsedABI,
      isTestnet: newContract.isTestnet ?? false,
      isActive: newContract.isActive ?? true,
    };

    const updatedContracts = [...(settings?.smartContracts || []), contractToAdd];
    updateSettings.mutate(
      {
        smartContracts: updatedContracts,
      },
      {
        onSuccess: () => {
          setShowAddForm(false);
          setNewContract({
            chainId: "",
            chainName: "",
            contractAddress: "",
            abi: "",
            isTestnet: false,
            isActive: true,
          });
        },
      },
    );
  };

  const handleDeleteContract = (contractId: string) => {
    const updatedContracts = settings?.smartContracts.filter((c) => c.id !== contractId) || [];
    updateSettings.mutate(
      {
        smartContracts: updatedContracts,
      },
      {
        onSuccess: () => {
          setOpenDeleteDialog(null);
          setExpandedContracts((prev) => {
            const newSet = new Set(prev);
            newSet.delete(contractId);
            return newSet;
          });
        },
      },
    );
  };

  const handleToggleActive = (contract: SmartContractAddress) => {
    if (!contract.id) return;
    
    setTogglingContractId(contract.id);
    const updatedContracts = settings?.smartContracts.map((c) =>
      c.id === contract.id ? { ...c, isActive: !c.isActive } : c
    ) || [];
    updateSettings.mutate(
      {
        smartContracts: updatedContracts,
      },
      {
        onSuccess: () => {
          setTogglingContractId(null);
        },
        onError: () => {
          setTogglingContractId(null);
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
          <h2 className="text-xl font-semibold">Smart Contracts</h2>
          <p className="text-muted-foreground text-sm">Manage smart contract addresses and configurations.</p>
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
          <h2 className="text-xl font-semibold">Smart Contracts</h2>
          <p className="text-muted-foreground text-sm">Manage smart contract addresses and configurations.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Unable to load smart contracts. Please try again.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Smart Contract Addresses</h2>
        <p className="text-muted-foreground text-sm">Manage sGHS smart contract addresses for each blockchain network.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Smart Contract Management</CardTitle>
              <CardDescription>Configure smart contract addresses for minting, redemption, and other operations.</CardDescription>
            </div>
            <Button onClick={() => setShowAddForm(!showAddForm)} variant="outline" size="sm" disabled={isSubmitting}>
              <Plus className="mr-2 size-4" />
              Add Contract
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {showAddForm && (
            <div className="rounded-lg border p-6 space-y-4 bg-muted/50">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-lg">Add New Contract</h3>
                <Button variant="ghost" size="sm" onClick={() => setShowAddForm(false)} disabled={isSubmitting}>
                  <X className="size-4" />
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Chain Name *</Label>
                  <Input
                    value={newContract.chainName || ""}
                    onChange={(e) => setNewContract({ ...newContract, chainName: e.target.value })}
                    placeholder="Base Sepolia"
                    disabled={isSubmitting}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Chain ID *</Label>
                  <Input
                    value={newContract.chainId || ""}
                    onChange={(e) => setNewContract({ ...newContract, chainId: e.target.value })}
                    placeholder="84532"
                    disabled={isSubmitting}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Contract Address *</Label>
                  <Input
                    value={newContract.contractAddress || ""}
                    onChange={(e) => setNewContract({ ...newContract, contractAddress: e.target.value })}
                    placeholder="0x82B4d91A6C0998137fcCA296e6B10763De1Bee82"
                    disabled={isSubmitting}
                    className="w-full font-mono"
                  />
                  <p className="text-xs text-muted-foreground">Ethereum address format (0x followed by 40 hex characters)</p>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>ABI (JSON)</Label>
                  <Textarea
                    value={typeof newContract.abi === "string" ? newContract.abi : JSON.stringify(newContract.abi || [], null, 2)}
                    onChange={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value);
                        setNewContract({ ...newContract, abi: parsed });
                      } catch {
                        setNewContract({ ...newContract, abi: e.target.value });
                      }
                    }}
                    placeholder='[{"type":"function","name":"mint",...}]'
                    disabled={isSubmitting}
                    className="w-full font-mono text-sm"
                    rows={8}
                  />
                  <p className="text-xs text-muted-foreground">JSON array or object containing the contract ABI.</p>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={newContract.isTestnet ?? false}
                    onCheckedChange={(checked) => setNewContract({ ...newContract, isTestnet: checked })}
                    disabled={isSubmitting}
                  />
                  <Label>Testnet</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={newContract.isActive ?? true}
                    onCheckedChange={(checked) => setNewContract({ ...newContract, isActive: checked })}
                    disabled={isSubmitting}
                  />
                  <Label>Active</Label>
                </div>
              </div>
              <div className="flex justify-end">
                <Button onClick={handleAddContract} disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Add Contract
                </Button>
              </div>
            </div>
          )}

          {settings?.smartContracts.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              No contracts configured. Click "Add Contract" to get started.
            </div>
          ) : (
            <div className="space-y-3">
              {settings?.smartContracts.map((contract) => {
                const isExpanded = expandedContracts.has(contract.id || "");
                const isABIExpanded = expandedABI.has(contract.id || "");
                const edited = editingContracts.get(contract.id || "") || contract;

                return (
                  <div key={contract.id} className="rounded-lg border">
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-3 flex-1">
                        <button
                          onClick={() => toggleContractExpanded(contract.id || "")}
                          className="flex items-center gap-2 hover:text-primary transition-colors"
                          disabled={isSubmitting}
                        >
                          {isExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                          <div className="text-left">
                            <div className="font-medium">{contract.chainName}</div>
                            <div className="text-xs text-muted-foreground">
                              Chain ID: {contract.chainId} • {contract.isTestnet ? "Testnet" : "Mainnet"}
                            </div>
                          </div>
                        </button>
                        {contract.isTestnet && <Badge variant="outline">Testnet</Badge>}
                        <Badge variant={contract.isActive ? "default" : "secondary"}>
                          {contract.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={contract.isActive}
                            onCheckedChange={() => handleToggleActive(contract)}
                            disabled={isSubmitting || togglingContractId === contract.id}
                          />
                          {togglingContractId === contract.id && (
                            <Loader2 className="size-4 animate-spin text-muted-foreground" />
                          )}
                        </div>
                        <AlertDialog open={openDeleteDialog === contract.id} onOpenChange={(open) => {
                          if (!open && !isDeleting) {
                            setOpenDeleteDialog(null);
                          }
                        }}>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isSubmitting}
                              onClick={() => setOpenDeleteDialog(contract.id || null)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Contract</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete the contract for "{contract.chainName}"? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel disabled={isDeleting} onClick={() => setOpenDeleteDialog(null)}>
                                Cancel
                              </AlertDialogCancel>
                              <AlertDialogAction
                                onClick={(e) => {
                                  e.preventDefault();
                                  handleDeleteContract(contract.id || "");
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
                              onChange={(e) => handleContractChange(contract.id || "", "chainId", e.target.value)}
                              disabled={isSubmitting}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Chain Name</Label>
                            <Input
                              value={edited.chainName || ""}
                              onChange={(e) => handleContractChange(contract.id || "", "chainName", e.target.value)}
                              disabled={isSubmitting}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2 sm:col-span-2">
                            <Label>Contract Address</Label>
                            <Input
                              value={edited.contractAddress || ""}
                              onChange={(e) => handleContractChange(contract.id || "", "contractAddress", e.target.value)}
                              disabled={isSubmitting}
                              className="w-full font-mono"
                            />
                            <p className="text-xs text-muted-foreground">Ethereum address format (0x followed by 40 hex characters)</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-6">
                          <div className="flex items-center space-x-2">
                            <Switch
                              checked={edited.isTestnet ?? false}
                              onCheckedChange={(checked) => handleContractChange(contract.id || "", "isTestnet", checked)}
                              disabled={isSubmitting}
                            />
                            <Label>Testnet</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Switch
                              checked={edited.isActive ?? true}
                              onCheckedChange={(checked) => handleContractChange(contract.id || "", "isActive", checked)}
                              disabled={isSubmitting}
                            />
                            <Label>Active</Label>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <Label>ABI</Label>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleABIExpanded(contract.id || "")}
                              disabled={isSubmitting}
                            >
                              {isABIExpanded ? (
                                <>
                                  <ChevronUp className="mr-2 size-4" />
                                  Hide ABI
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="mr-2 size-4" />
                                  Toggle ABI field
                                </>
                              )}
                            </Button>
                          </div>
                          {isABIExpanded && (
                            <div className="rounded-lg border p-4 bg-background">
                              <div className="flex items-center justify-between mb-2">
                                <p className="text-sm text-muted-foreground">
                                  {Array.isArray(edited.abi) && edited.abi.length > 0
                                    ? `ABI configured (${edited.abi.length} items)`
                                    : "No ABI configured"}
                                </p>
                              </div>
                              <Textarea
                                value={typeof edited.abi === "string" ? edited.abi : JSON.stringify(edited.abi || [], null, 2)}
                                onChange={(e) => {
                                  try {
                                    const parsed = JSON.parse(e.target.value);
                                    handleContractChange(contract.id || "", "abi", parsed);
                                  } catch {
                                    handleContractChange(contract.id || "", "abi", e.target.value);
                                  }
                                }}
                                disabled={isSubmitting}
                                className="w-full font-mono text-sm"
                                rows={12}
                              />
                            </div>
                          )}
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            onClick={() => {
                              const newEditing = new Map(editingContracts);
                              newEditing.delete(contract.id || "");
                              setEditingContracts(newEditing);
                            }}
                            disabled={isSubmitting}
                          >
                            Cancel
                          </Button>
                          <Button onClick={() => handleSaveContract(contract.id || "")} disabled={isSubmitting}>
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
