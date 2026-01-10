import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Network, Wallet, ArrowRight } from "lucide-react";

const blockchainItems = [
  {
    id: "wallet-setup",
    title: "Wallet Setup",
    description: "Configure mint and burn wallets for each blockchain network. Set up separate wallets for minting and burning tokens.",
    icon: Wallet,
    href: "/platform/management/blockchain/wallet-setup",
  },
];

export default function BlockchainManagementPage() {
  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4 pb-8">
        <div className="space-y-2 mb-16">
          <h1 className="text-2xl font-bold tracking-tight">
            Blockchain Management
          </h1>
          <p className="text-muted-foreground">
            Manage blockchain configurations, wallet setups, and smart contract
            settings for all supported networks.
          </p>
        </div>
        <div className="mt-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {blockchainItems.map((item) => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.id}
                  className="hover:shadow-lg transition-shadow cursor-pointer"
                >
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <CardTitle className="text-lg">{item.title}</CardTitle>
                    </div>
                    <CardDescription>{item.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Link href={item.href}>
                      <Button className="w-full" variant="outline">
                        Manage
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

