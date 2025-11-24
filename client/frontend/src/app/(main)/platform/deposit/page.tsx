"use client";

import { useState } from "react";

import { toast } from "sonner";

import depositsData from "./_components/data.json";
import { DepositForm } from "./_components/deposit-form";
import { DepositHistory } from "./_components/deposit-history";
import { DepositMethods } from "./_components/deposit-methods";
import {
  DepositsData,
  DepositFormData,
  DepositMethodType,
} from "./_components/schema";

export default function Page() {
  const [data] = useState<DepositsData>(depositsData as DepositsData);
  const [selectedMethod, setSelectedMethod] =
    useState<DepositMethodType | null>(
      data.depositMethods.find((method) => method.id === "bank_transfer") ||
        null,
    );
  const [isLoading, setIsLoading] = useState(false);

  const handleSelectMethod = (method: DepositMethodType) => {
    setSelectedMethod(method);
    toast.info(`Selected ${method.name}`, {
      description: `Processing time: ${method.processingTime}`,
    });
  };

  const handleDepositSubmit = async (formData: DepositFormData) => {
    setIsLoading(true);

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Here you would typically make an API call to initiate the deposit
      console.log("Initiating deposit:", formData);

      toast.success("Deposit initiated successfully!", {
        description: `${formData.amount} GHS deposit via ${formData.provider} is being processed`,
      });

      // Reset form
      setSelectedMethod(null);
    } catch (error) {
      toast.error("Failed to initiate deposit", {
        description:
          "Please try again or contact support if the issue persists.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewAllDeposits = () => {
    toast.info("View All Deposits", {
      description: "Complete deposit history page coming soon",
    });
  };

  return (
    <div className="@container/main flex flex-col gap-6">
      <div className="flex justify-center">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-4 w-full max-w-6xl">
          {/* Deposit Methods */}
          <div className="lg:col-span-1">
            <DepositMethods
              methods={data.depositMethods}
              selectedMethod={selectedMethod?.id || null}
              onSelectMethod={handleSelectMethod}
            />
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <DepositForm
              selectedMethod={selectedMethod}
              userInfo={data.userInfo}
              onSubmit={handleDepositSubmit}
              isLoading={isLoading}
            />

            {/* <DepositHistory
              deposits={data.recentDeposits}
              onViewAll={handleViewAllDeposits}
            /> */}
          </div>
        </div>
      </div>
    </div>
  );
}
