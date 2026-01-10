"use client";

import React, { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Save, RotateCcw, FileCode, Coins, Network, Plus, Trash2, Wallet, ChevronDown, ChevronUp } from "lucide-react";
import { useForm, useFieldArray } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { DataTable } from "@/app/(main)/platform/management/redeem/burn-addresses/_components/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateBlockchainSettings } from "@/hooks/settings/use-blockchain-settings";
import { useBurnAddresses } from "@/hooks/use-burn-addresses";
import {
  BlockchainSettings,
  UpdateBlockchainSettingsDto,
  SmartContractAddress,
  TokenConfig,
  ChainConfig,
} from "@/types/settings/blockchain";

// Zod schema for validation
const smartContractSchema = z.object({
  id: z.string().optional(),
  chainId: z.string().min(1, "Chain ID is required"),
  chainName: z.string().min(1, "Chain name is required"),
  contractAddress: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/, "Must be a valid Ethereum address"),
  abi: z
    .union([z.array(z.any()), z.record(z.any()), z.string()])
    .optional()
    .refine(
      (val) => {
        if (!val || val === "") return true; // Optional
        if (typeof val === "string") {
          try {
            JSON.parse(val);
            return true;
          } catch {
            return false;
          }
        }
        return true; // Already parsed JSON
      },
      { message: "ABI must be valid JSON" },
    ),
  isTestnet: z.boolean(),
  isActive: z.boolean(),
});

const tokenConfigSchema = z.object({
  id: z.string().optional(),
  symbol: z.string().min(1, "Symbol is required"),
  name: z.string().min(1, "Name is required"),
  decimals: z.number().min(0).max(18),
  type: z.enum(["stablecoin", "native", "other"]),
  isActive: z.boolean(),
});

const chainConfigSchema = z.object({
  id: z.string().optional(),
  chainId: z.string().min(1, "Chain ID is required"),
  chainIdHex: z
    .string()
    .regex(/^0x[a-fA-F0-9]+$/, "Must be a valid hex string"),
  name: z.string().min(1, "Chain name is required"),
  shortName: z.string().min(1, "Short name is required"),
  rpcUrl: z.string().url("Must be a valid URL"),
  rpcUrls: z.array(z.string().url("Must be a valid URL").or(z.literal(""))),
  nativeCurrency: z.object({
    name: z.string().min(1),
    symbol: z.string().min(1),
    decimals: z.number().min(0).max(18),
  }),
  blockExplorer: z.string().url("Must be a valid URL"),
  blockExplorerApi: z
    .string()
    .url("Must be a valid URL")
    .optional()
    .or(z.literal("")),
  isTestnet: z.boolean(),
  isActive: z.boolean(),
  gasPrice: z
    .object({
      min: z.string(),
      max: z.string(),
    })
    .optional(),
});

const blockchainSettingsSchema = z.object({
  smartContracts: z.array(smartContractSchema),
  tokens: z.array(tokenConfigSchema),
  chains: z.array(chainConfigSchema),
  defaultChain: z.string().min(1, "Default chain is required"),
});

type BlockchainSettingsFormData = z.infer<typeof blockchainSettingsSchema>;

interface BlockchainSettingsFormProps {
  settings: BlockchainSettings;
}

export function BlockchainSettingsForm({
  settings,
}: BlockchainSettingsFormProps) {
  const updateMutation = useUpdateBlockchainSettings();
  const [hasChanges, setHasChanges] = useState(false);

  const form = useForm<BlockchainSettingsFormData>({
    resolver: zodResolver(blockchainSettingsSchema),
    defaultValues: {
      smartContracts: settings.smartContracts,
      tokens: settings.tokens,
      chains: settings.chains,
      defaultChain: settings.defaultChain,
    },
  });

  const {
    fields: smartContractFields,
    append: appendSmartContract,
    remove: removeSmartContract,
  } = useFieldArray({
    control: form.control,
    name: "smartContracts",
  });

  const {
    fields: tokenFields,
    append: appendToken,
    remove: removeToken,
  } = useFieldArray({
    control: form.control,
    name: "tokens",
  });

  const {
    fields: chainFields,
    append: appendChain,
    remove: removeChain,
  } = useFieldArray({
    control: form.control,
    name: "chains",
  });

  // Track form changes
  const originalValues = form.formState.defaultValues;

  // Check if form has changes
  React.useEffect(() => {
    const subscription = form.watch(() => {
      const currentValues = form.getValues();
      const currentStr = JSON.stringify(currentValues);
      const originalStr = JSON.stringify(originalValues);
      const changed = currentStr !== originalStr;

      if (changed !== hasChanges) {
        console.log("📝 Form changes detected:", {
          changed,
          currentValues,
          originalValues,
        });
        setHasChanges(changed);
      }
    });
    return () => subscription.unsubscribe();
  }, [form, originalValues, hasChanges]);

  const onSubmit = async (data: BlockchainSettingsFormData) => {
    console.log("✅ Form submitted with data:", data);
    console.log("Form errors:", form.formState.errors);

    try {
      // Ensure id fields are preserved for existing items and ABI is properly formatted
      const updateData: UpdateBlockchainSettingsDto = {
        smartContracts: data.smartContracts.map((sc) => ({
          ...sc,
          // Ensure ABI is a valid object/array or undefined
          abi:
            sc.abi && typeof sc.abi === "string"
              ? (() => {
                  try {
                    return JSON.parse(sc.abi);
                  } catch {
                    return undefined;
                  }
                })()
              : sc.abi,
        })),
        tokens: data.tokens,
        chains: data.chains,
        defaultChain: data.defaultChain,
      };

      console.log("📤 Sending update data:", updateData);
      await updateMutation.mutateAsync(updateData);
      setHasChanges(false);
      form.reset(data); // Update default values
    } catch (error) {
      console.error("❌ Failed to update blockchain settings:", error);
      // Error is already handled by the mutation hook's onError
    }
  };

  // Add error handler for form validation
  const onError = (errors: any) => {
    console.error("❌ Form validation errors:", errors);
    const errorCount = Object.keys(errors).length;
    toast.error("Please fix validation errors before submitting", {
      description: `${errorCount} field(s) have errors. Check the form for details.`,
    });
  };

  const handleReset = () => {
    form.reset();
    setHasChanges(false);
    toast.info("Form reset to original values");
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit, onError)}
        className="space-y-6"
      >
        {/* Sticky Save Button Bar */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b pb-4 mb-6">
          <div className="flex items-center justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              disabled={updateMutation.isPending || !hasChanges}
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </Button>
            <Button
              type="submit"
              disabled={updateMutation.isPending || !hasChanges}
              className="min-w-[120px]"
              onClick={(e) => {
                console.log("🔘 Save button clicked", {
                  hasChanges,
                  isPending: updateMutation.isPending,
                  isValid: form.formState.isValid,
                  errors: form.formState.errors,
                  isDirty: form.formState.isDirty,
                  formValues: form.getValues(),
                });

                // If button is disabled, show why
                if (!hasChanges) {
                  console.warn("⚠️ Button disabled: No changes detected");
                  toast.info(
                    "No changes detected. Make changes to the form to enable save.",
                  );
                }
              }}
            >
              <Save className="h-4 w-4 mr-2" />
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="smart-contracts" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger
              value="smart-contracts"
              className="flex items-center gap-2"
            >
              <FileCode className="h-4 w-4" />
              <span className="hidden sm:inline">Smart Contracts</span>
            </TabsTrigger>
            <TabsTrigger value="tokens" className="flex items-center gap-2">
              <Coins className="h-4 w-4" />
              <span className="hidden sm:inline">Tokens</span>
            </TabsTrigger>
            <TabsTrigger value="chains" className="flex items-center gap-2">
              <Network className="h-4 w-4" />
              <span className="hidden sm:inline">Chains</span>
            </TabsTrigger>
            <TabsTrigger
              value="burn-addresses"
              className="flex items-center gap-2"
            >
              <Wallet className="h-4 w-4" />
              <span className="hidden sm:inline">Burn Addresses</span>
            </TabsTrigger>
          </TabsList>

          {/* Smart Contracts Tab */}
          <TabsContent value="smart-contracts" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Smart Contract Addresses</CardTitle>
                    <CardDescription>
                      Manage sGHS smart contract addresses for each blockchain
                      network.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      appendSmartContract({
                        chainId: "",
                        chainName: "",
                        contractAddress: "",
                        abi: undefined,
                        isTestnet: false,
                        isActive: true,
                      })
                    }
                    disabled={updateMutation.isPending}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Contract
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {smartContractFields.map((field, index) => (
                    <AccordionItem
                      key={field.id}
                      value={`contract-${index}`}
                      className="border rounded-lg px-4 mb-2"
                    >
                      <div className="flex items-center justify-between w-full">
                        {/* Left side - Contract info and badges */}
                        <div className="flex items-center gap-3">
                          <div>
                            <div className="font-medium">
                              {form.watch(
                                `smartContracts.${index}.chainName`,
                              ) || "New Contract"}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Chain ID:{" "}
                              {form.watch(`smartContracts.${index}.chainId`) ||
                                "Not set"}
                            </div>
                          </div>
                          {form.watch(`smartContracts.${index}.isTestnet`) && (
                            <Badge variant="secondary" className="text-xs">
                              Testnet
                            </Badge>
                          )}
                          {form.watch(`smartContracts.${index}.isActive`) ? (
                            <Badge variant="default" className="text-xs">
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs">
                              Inactive
                            </Badge>
                          )}
                        </div>
                        {/* Right side - Delete button and accordion arrow */}
                        <div className="flex items-center gap-2">
                          {smartContractFields.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeSmartContract(index);
                              }}
                              disabled={updateMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          )}
                          <AccordionTrigger className="hover:no-underline [&>svg]:ml-0">
                            <span className="sr-only">
                              Toggle contract details
                            </span>
                          </AccordionTrigger>
                        </div>
                      </div>
                      <AccordionContent>
                        <div className="space-y-4 pt-4">
                          <div className="grid gap-4 md:grid-cols-2">
                            <FormField
                              control={form.control}
                              name={`smartContracts.${index}.chainId`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Chain ID</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="137"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`smartContracts.${index}.chainName`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Chain Name</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="Polygon"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`smartContracts.${index}.contractAddress`}
                              render={({ field }) => (
                                <FormItem className="md:col-span-2">
                                  <FormLabel>Contract Address</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="0x..."
                                      {...field}
                                      disabled={updateMutation.isPending}
                                      className="font-mono"
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    Ethereum address format (0x followed by 40
                                    hex characters)
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`smartContracts.${index}.abi`}
                              render={({ field }) => {
                                const [isAbiOpen, setIsAbiOpen] =
                                  React.useState(false);
                                const hasAbi =
                                  field.value &&
                                  (typeof field.value === "string"
                                    ? field.value.trim().length > 0
                                    : Array.isArray(field.value) ||
                                      typeof field.value === "object");

                                return (
                                  <FormItem className="md:col-span-2">
                                    <Collapsible
                                      open={isAbiOpen}
                                      onOpenChange={setIsAbiOpen}
                                      className="w-full"
                                    >
                                      <div className="flex items-center justify-between">
                                        <div className="space-y-0.5">
                                          <FormLabel>
                                            ABI (Application Binary Interface)
                                          </FormLabel>
                                          <FormDescription className="text-xs">
                                            JSON array or object containing the
                                            contract ABI.{" "}
                                            {hasAbi && "(ABI configured)"}
                                          </FormDescription>
                                        </div>
                                        <CollapsibleTrigger asChild>
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="h-8 w-8 p-0"
                                          >
                                            {isAbiOpen ? (
                                              <ChevronUp className="h-4 w-4" />
                                            ) : (
                                              <ChevronDown className="h-4 w-4" />
                                            )}
                                            <span className="sr-only">
                                              Toggle ABI field
                                            </span>
                                          </Button>
                                        </CollapsibleTrigger>
                                      </div>
                                      <CollapsibleContent className="mt-2">
                                        <FormControl>
                                          <Textarea
                                            placeholder='[{"type":"function","name":"transfer",...}]'
                                            value={
                                              field.value
                                                ? typeof field.value ===
                                                  "string"
                                                  ? field.value
                                                  : JSON.stringify(
                                                      field.value,
                                                      null,
                                                      2,
                                                    )
                                                : ""
                                            }
                                            onChange={(e) => {
                                              const value =
                                                e.target.value.trim();
                                              if (!value) {
                                                field.onChange(undefined);
                                                return;
                                              }
                                              try {
                                                const parsed =
                                                  JSON.parse(value);
                                                field.onChange(parsed);
                                              } catch (error) {
                                                // Invalid JSON - still update field but mark as error
                                                field.onChange(value);
                                              }
                                            }}
                                            onBlur={field.onBlur}
                                            disabled={updateMutation.isPending}
                                            className="font-mono min-h-[200px]"
                                          />
                                        </FormControl>
                                      </CollapsibleContent>
                                      <FormMessage />
                                    </Collapsible>
                                  </FormItem>
                                );
                              }}
                            />
                          </div>
                          <div className="flex items-center gap-4">
                            <FormField
                              control={form.control}
                              name={`smartContracts.${index}.isTestnet`}
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                                  <FormControl>
                                    <Switch
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <div className="space-y-1 leading-none">
                                    <FormLabel>Testnet</FormLabel>
                                  </div>
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`smartContracts.${index}.isActive`}
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                                  <FormControl>
                                    <Switch
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <div className="space-y-1 leading-none">
                                    <FormLabel>Active</FormLabel>
                                  </div>
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Token Configuration Tab */}
          <TabsContent value="tokens" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Token Configuration</CardTitle>
                    <CardDescription>
                      Configure supported tokens and their properties.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      appendToken({
                        symbol: "",
                        name: "",
                        decimals: 18,
                        type: "stablecoin",
                        isActive: true,
                      })
                    }
                    disabled={updateMutation.isPending}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Token
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {tokenFields.map((field, index) => (
                    <AccordionItem
                      key={field.id}
                      value={`token-${index}`}
                      className="border rounded-lg px-4 mb-2"
                    >
                      <div className="flex items-center justify-between w-full">
                        {/* Left side - Token info and badges */}
                        <div className="flex items-center gap-3">
                          <div>
                            <div className="font-medium">
                              {form.watch(`tokens.${index}.symbol`) ||
                                "New Token"}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {form.watch(`tokens.${index}.name`) ||
                                "Token name"}
                            </div>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {form.watch(`tokens.${index}.type`) || "stablecoin"}
                          </Badge>
                          {form.watch(`tokens.${index}.isActive`) ? (
                            <Badge variant="default" className="text-xs">
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-xs">
                              Inactive
                            </Badge>
                          )}
                        </div>
                        {/* Right side - Delete button and accordion arrow */}
                        <div className="flex items-center gap-2">
                          {tokenFields.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeToken(index);
                              }}
                              disabled={updateMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          )}
                          <AccordionTrigger className="hover:no-underline [&>svg]:ml-0">
                            <span className="sr-only">
                              Toggle token details
                            </span>
                          </AccordionTrigger>
                        </div>
                      </div>
                      <AccordionContent>
                        <div className="space-y-4 pt-4">
                          <div className="grid gap-4 md:grid-cols-2">
                            <FormField
                              control={form.control}
                              name={`tokens.${index}.symbol`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Symbol</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="sGHS"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`tokens.${index}.name`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Name</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="Stable Ghana Cedi"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`tokens.${index}.decimals`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Decimals</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      min={0}
                                      max={18}
                                      {...field}
                                      onChange={(e) =>
                                        field.onChange(
                                          parseInt(e.target.value, 10),
                                        )
                                      }
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    Number of decimal places (0-18)
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`tokens.${index}.type`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Type</FormLabel>
                                  <Select
                                    onValueChange={field.onChange}
                                    defaultValue={field.value}
                                    disabled={updateMutation.isPending}
                                  >
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="stablecoin">
                                        Stablecoin
                                      </SelectItem>
                                      <SelectItem value="native">
                                        Native
                                      </SelectItem>
                                      <SelectItem value="other">
                                        Other
                                      </SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`tokens.${index}.isActive`}
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-center space-x-3 space-y-0 md:col-span-2">
                                  <FormControl>
                                    <Switch
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <div className="space-y-1 leading-none">
                                    <FormLabel>Active</FormLabel>
                                  </div>
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Chain Configuration Tab */}
          <TabsContent value="chains" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Chain Configuration</CardTitle>
                    <CardDescription>
                      Configure blockchain network settings, RPC endpoints, and
                      gas prices.
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <FormField
                      control={form.control}
                      name="defaultChain"
                      render={({ field }) => (
                        <FormItem>
                          {/* <FormLabel className="text-sm">Default Chain</FormLabel> */}
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            disabled={updateMutation.isPending}
                          >
                            <FormControl>
                              <SelectTrigger className="w-[180px]">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {chainFields
                                .map((chainField, idx) => {
                                  const chain = form.watch(`chains.${idx}`);
                                  return { chainField, chain, idx };
                                })
                                .filter(
                                  ({ chain }) =>
                                    chain.chainId &&
                                    chain.chainId.trim() !== "",
                                )
                                .map(({ chainField, chain, idx }) => (
                                  <SelectItem
                                    key={chainField.id}
                                    value={chain.chainId}
                                  >
                                    {chain.name || "Unnamed Chain"} (
                                    {chain.chainId})
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        appendChain({
                          chainId: "",
                          chainIdHex: "",
                          name: "",
                          shortName: "",
                          rpcUrl: "",
                          rpcUrls: [],
                          nativeCurrency: {
                            name: "",
                            symbol: "",
                            decimals: 18,
                          },
                          blockExplorer: "",
                          blockExplorerApi: "",
                          isTestnet: false,
                          isActive: true,
                        })
                      }
                      disabled={updateMutation.isPending}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Chain
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {chainFields.map((field, index) => (
                    <AccordionItem
                      key={field.id}
                      value={`chain-${index}`}
                      className="border rounded-lg px-4 mb-2"
                    >
                      <div className="flex items-center justify-between w-full">
                        {/* Left side - Chain info and badges */}
                        <div className="flex items-center gap-3">
                          <div>
                            <div className="font-medium">
                              {form.watch(`chains.${index}.name`) ||
                                "New Chain"}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Chain ID:{" "}
                              {form.watch(`chains.${index}.chainId`) ||
                                "Not set"}
                            </div>
                          </div>
                          {form.watch(`chains.${index}.isTestnet`) && (
                            <Badge variant="secondary" className="text-xs">
                              Testnet
                            </Badge>
                          )}
                          {form.watch(`chains.${index}.isActive`) ? (
                            <Badge variant="default" className="text-xs">
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs">
                              Inactive
                            </Badge>
                          )}
                          {form.watch("defaultChain") ===
                            form.watch(`chains.${index}.chainId`) && (
                            <Badge variant="default" className="text-xs">
                              Default
                            </Badge>
                          )}
                        </div>
                        {/* Right side - Delete button and accordion arrow */}
                        <div className="flex items-center gap-2">
                          {chainFields.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeChain(index);
                              }}
                              disabled={updateMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          )}
                          <AccordionTrigger className="hover:no-underline [&>svg]:ml-0">
                            <span className="sr-only">
                              Toggle chain details
                            </span>
                          </AccordionTrigger>
                        </div>
                      </div>
                      <AccordionContent>
                        <div className="space-y-4 pt-4">
                          <div className="grid gap-4 md:grid-cols-2">
                            <FormField
                              control={form.control}
                              name={`chains.${index}.chainId`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Chain ID</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="137"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`chains.${index}.chainIdHex`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Chain ID (Hex)</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="0x89"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                      className="font-mono"
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`chains.${index}.name`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Chain Name</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="Polygon"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`chains.${index}.shortName`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Short Name</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="polygon"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`chains.${index}.rpcUrl`}
                              render={({ field }) => (
                                <FormItem className="md:col-span-2">
                                  <FormLabel>Primary RPC URL</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="https://polygon-rpc.com"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <div className="md:col-span-2">
                              <FormLabel>Additional RPC URLs</FormLabel>
                              <div className="space-y-2 mt-2">
                                {form
                                  .watch(`chains.${index}.rpcUrls`)
                                  ?.map((url, urlIndex) => (
                                    <div
                                      key={urlIndex}
                                      className="flex items-center gap-2"
                                    >
                                      <Input
                                        value={url}
                                        onChange={(e) => {
                                          const currentUrls =
                                            form.getValues(
                                              `chains.${index}.rpcUrls`,
                                            ) || [];
                                          const newUrls = [...currentUrls];
                                          newUrls[urlIndex] = e.target.value;
                                          form.setValue(
                                            `chains.${index}.rpcUrls`,
                                            newUrls,
                                          );
                                        }}
                                        placeholder="https://rpc-mainnet.matic.network"
                                        disabled={updateMutation.isPending}
                                        className="flex-1"
                                      />
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                          const currentUrls =
                                            form.getValues(
                                              `chains.${index}.rpcUrls`,
                                            ) || [];
                                          const newUrls = currentUrls.filter(
                                            (_, i) => i !== urlIndex,
                                          );
                                          form.setValue(
                                            `chains.${index}.rpcUrls`,
                                            newUrls,
                                          );
                                        }}
                                        disabled={updateMutation.isPending}
                                      >
                                        <Trash2 className="h-4 w-4 text-destructive" />
                                      </Button>
                                    </div>
                                  ))}
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const currentUrls =
                                      form.getValues(
                                        `chains.${index}.rpcUrls`,
                                      ) || [];
                                    form.setValue(`chains.${index}.rpcUrls`, [
                                      ...currentUrls,
                                      "",
                                    ]);
                                  }}
                                  disabled={updateMutation.isPending}
                                >
                                  <Plus className="h-4 w-4 mr-2" />
                                  Add RPC URL
                                </Button>
                              </div>
                              <FormDescription>
                                Additional RPC endpoints for redundancy and
                                failover
                              </FormDescription>
                            </div>
                            <FormField
                              control={form.control}
                              name={`chains.${index}.blockExplorer`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Block Explorer</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="https://polygonscan.com"
                                      {...field}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`chains.${index}.blockExplorerApi`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>
                                    Block Explorer API (Optional)
                                  </FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="https://api.polygonscan.com/api"
                                      {...field}
                                      value={field.value ?? ""}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <Separator className="md:col-span-2" />
                          <div className="md:col-span-2">
                            <FormLabel>Native Currency</FormLabel>
                            <div className="grid gap-4 md:grid-cols-3 mt-2">
                              <FormField
                                control={form.control}
                                name={`chains.${index}.nativeCurrency.name`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Name</FormLabel>
                                    <FormControl>
                                      <Input
                                        placeholder="MATIC"
                                        {...field}
                                        disabled={updateMutation.isPending}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name={`chains.${index}.nativeCurrency.symbol`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Symbol</FormLabel>
                                    <FormControl>
                                      <Input
                                        placeholder="MATIC"
                                        {...field}
                                        disabled={updateMutation.isPending}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name={`chains.${index}.nativeCurrency.decimals`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Decimals</FormLabel>
                                    <FormControl>
                                      <Input
                                        type="number"
                                        min={0}
                                        max={18}
                                        {...field}
                                        onChange={(e) =>
                                          field.onChange(
                                            parseInt(e.target.value, 10),
                                          )
                                        }
                                        disabled={updateMutation.isPending}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>
                          </div>
                          {form.watch(`chains.${index}.gasPrice`) && (
                            <>
                              <Separator className="md:col-span-2" />
                              <div className="md:col-span-2">
                                <FormLabel>Gas Price (Gwei)</FormLabel>
                                <div className="grid gap-4 md:grid-cols-2 mt-2">
                                  <FormField
                                    control={form.control}
                                    name={`chains.${index}.gasPrice.min`}
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Min</FormLabel>
                                        <FormControl>
                                          <Input
                                            placeholder="30"
                                            {...field}
                                            disabled={updateMutation.isPending}
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  <FormField
                                    control={form.control}
                                    name={`chains.${index}.gasPrice.max`}
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Max</FormLabel>
                                        <FormControl>
                                          <Input
                                            placeholder="100"
                                            {...field}
                                            disabled={updateMutation.isPending}
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                </div>
                              </div>
                            </>
                          )}
                          <Separator className="md:col-span-2" />
                          <div className="flex items-center gap-4 md:col-span-2">
                            <FormField
                              control={form.control}
                              name={`chains.${index}.isTestnet`}
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                                  <FormControl>
                                    <Switch
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <div className="space-y-1 leading-none">
                                    <FormLabel>Testnet</FormLabel>
                                  </div>
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`chains.${index}.isActive`}
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                                  <FormControl>
                                    <Switch
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                      disabled={updateMutation.isPending}
                                    />
                                  </FormControl>
                                  <div className="space-y-1 leading-none">
                                    <FormLabel>Active</FormLabel>
                                  </div>
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Burn Addresses Tab */}
          <TabsContent value="burn-addresses" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Burn Addresses</CardTitle>
                <CardDescription>
                  Manage burn wallet addresses for token redemptions. These
                  addresses are used to receive and burn sGHS tokens when users
                  redeem.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BurnAddressesTable />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </form>
    </Form>
  );
}

// Separate component for burn addresses table to avoid form integration issues
function BurnAddressesTable() {
  const { data, isLoading, error } = useBurnAddresses();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">
            Loading burn addresses...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
        <p className="text-sm text-destructive">
          Failed to load burn addresses: {error.message || "Unknown error"}
        </p>
      </div>
    );
  }

  const burnAddresses = data?.burnAddresses || [];

  return <DataTable data={burnAddresses} />;
}
