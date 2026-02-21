"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileCode, Network, Wallet } from "lucide-react";
import type { BlockchainSettingsResponse } from "@/lib/api/blockchain-settings";

import { SmartContractsTab } from "./smart-contracts-tab";
import { ChainsTab } from "./chains-tab";
import { WalletSetupTab } from "./wallet-setup-tab";

interface BlockchainSettingsPageClientProps {
  initialData: BlockchainSettingsResponse;
}

export function BlockchainSettingsPageClient({ initialData }: BlockchainSettingsPageClientProps) {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Blockchain & Wallet Settings</h1>
        <p className="text-muted-foreground">
          Manage smart contract addresses, token configurations, chain settings, and wallet integrations.
        </p>
      </div>

      <Tabs defaultValue="smart-contracts" className="w-full">
        <TabsList className="inline-flex w-full overflow-x-auto">
          <TabsTrigger value="smart-contracts" className="flex items-center gap-2 whitespace-nowrap">
            <FileCode className="size-4" />
            <span>Smart Contracts</span>
          </TabsTrigger>
          <TabsTrigger value="chains" className="flex items-center gap-2 whitespace-nowrap">
            <Network className="size-4" />
            <span>Chains</span>
          </TabsTrigger>
          <TabsTrigger value="wallet-setup" className="flex items-center gap-2 whitespace-nowrap">
            <Wallet className="size-4" />
            <span>Wallet Setup</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="smart-contracts" className="mt-6">
          <SmartContractsTab initialData={initialData} />
        </TabsContent>

        <TabsContent value="chains" className="mt-6">
          <ChainsTab initialData={initialData} />
        </TabsContent>

        <TabsContent value="wallet-setup" className="mt-6">
          <WalletSetupTab initialData={initialData} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

