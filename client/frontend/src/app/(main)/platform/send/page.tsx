"use client";

import { useState } from "react";

import { toast } from "sonner";

import sendData from "./_components/data.json";
import { SendData, SendFormData } from "./_components/schema";
import { SendForm } from "./_components/send-form";

export default function Page() {
  const [data] = useState<SendData>(sendData as SendData);
  const [isLoading, setIsLoading] = useState(false);

  const handleSendTransaction = async (formData: SendFormData) => {
    setIsLoading(true);

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Here you would typically make an API call to send the transaction
      console.log("Sending transaction:", formData);

      toast.success("Transaction sent successfully!", {
        description: `${formData.amount} ${formData.currency} sent to ${formData.recipientName}`,
      });

      // Reset form or redirect
    } catch (error) {
      toast.error("Failed to send transaction", {
        description:
          "Please try again or contact support if the issue persists.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="@container/main flex flex-col gap-6">
      <div className="flex justify-center">
        <div className="w-full max-w-2xl">
          <SendForm
            walletInfo={data.walletInfo}
            onSubmit={handleSendTransaction}
            isLoading={isLoading}
          />
        </div>
      </div>
    </div>
  );
}
