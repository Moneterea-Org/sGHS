"use client";

import { useState } from "react";

import { toast } from "sonner";

import receiveData from "./_components/data.json";
import { QRCode } from "./_components/qr-code";
import { RecentReceipts } from "./_components/recent-receipts";
import { ReceiveData } from "./_components/schema";

export default function Page() {
  const [data] = useState<ReceiveData>(receiveData as ReceiveData);

  const handleViewAllReceipts = () => {
    toast.info("View All Receipts", {
      description: "Transaction history page coming soon",
    });
  };

  return (
    <div className="@container/main flex flex-col gap-6">
      <div className="flex justify-center">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-4 w-full max-w-4xl">
          {/* QR Code and Wallet Info */}
          <QRCode walletInfo={data.walletInfo} />

          {/* Recent Receipts */}
          <RecentReceipts
            receipts={data.recentReceipts}
            onViewAll={handleViewAllReceipts}
          />
        </div>
      </div>
    </div>
  );
}
