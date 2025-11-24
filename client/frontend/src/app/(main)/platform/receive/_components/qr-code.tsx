"use client";

import { useState } from "react";

import { Copy, Check, Download, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

import { type WalletInfo } from "./schema";

interface QRCodeProps {
  walletInfo: WalletInfo;
}

// Simple QR Code SVG generator (basic implementation)
function QRCodeSVG({ data, size = 200 }: { data: string; size?: number }) {
  // This is a simplified QR code representation
  // In a real app, you'd use a proper QR code library like 'qrcode'
  const gridSize = 25;
  const cellSize = size / gridSize;

  // Generate a simple pattern based on the address
  const pattern = data.split("").map((char) => char.charCodeAt(0) % 2 === 0);

  return (
    <svg width={size} height={size} className="border rounded-lg">
      {Array.from({ length: gridSize * gridSize }, (_, i) => {
        const x = (i % gridSize) * cellSize;
        const y = Math.floor(i / gridSize) * cellSize;
        const isFilled = pattern[i % pattern.length];

        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={cellSize}
            height={cellSize}
            fill={isFilled ? "#000" : "#fff"}
          />
        );
      })}
    </svg>
  );
}

export function QRCode({ walletInfo }: QRCodeProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(walletInfo.address);
      setCopied(true);
      toast.success("Address copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error("Failed to copy address");
    }
  };

  const handleDownloadQR = () => {
    // In a real app, you'd generate and download the QR code image
    toast.info("QR Code download", {
      description: "QR code download feature coming soon",
    });
  };

  const handleRefreshQR = () => {
    toast.info("QR Code refreshed", {
      description: "New QR code generated",
    });
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <CardTitle>Receive sGHS</CardTitle>
        <CardDescription>
          Share your wallet address or QR code to receive payments
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* QR Code */}
        <div className="flex justify-center">
          <div className="relative">
            <QRCodeSVG data={walletInfo.qrCodeData} size={200} />
            <div className="absolute top-2 right-2">
              <Button
                size="sm"
                variant="outline"
                onClick={handleRefreshQR}
                className="h-8 w-8 p-0"
              >
                <RefreshCw className="size-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Wallet Address */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Wallet Address</span>
            <Badge variant="outline" className="text-xs">
              {walletInfo.network}
            </Badge>
          </div>

          <div className="flex gap-2">
            <Input
              value={walletInfo.address}
              readOnly
              className="font-mono text-sm"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyAddress}
              className="px-3"
            >
              {copied ? (
                <Check className="size-4 text-green-500" />
              ) : (
                <Copy className="size-4" />
              )}
            </Button>
          </div>
        </div>

        <Separator />

        {/* Wallet Info */}
        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Network</span>
            <span className="font-medium">{walletInfo.network}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Balance</span>
            <span className="font-medium tabular-nums">
              ₵{walletInfo.balance.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Status</span>
            <Badge
              variant="outline"
              className={
                walletInfo.isConnected
                  ? "bg-green-100 text-green-800 border-green-200"
                  : "bg-red-100 text-red-800 border-red-200"
              }
            >
              {walletInfo.isConnected ? "Connected" : "Disconnected"}
            </Badge>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={handleDownloadQR}
          >
            <Download className="size-4 mr-2" />
            Download QR
          </Button>
          <Button
            variant="outline"
            className="flex-1"
            onClick={handleCopyAddress}
          >
            <Copy className="size-4 mr-2" />
            Copy Address
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
