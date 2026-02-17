"use client";

import { useState } from "react";

import { toast } from "sonner";

import withdrawData from "./_components/data.json";
import {
  WithdrawalsData,
  WithdrawalFormData,
  WithdrawalMethodType,
} from "./_components/schema";
import { WithdrawalForm } from "./_components/withdrawal-form";
import { WithdrawalHistory } from "./_components/withdrawal-history";
import { WithdrawalMethods } from "./_components/withdrawal-methods";

export default function Page() {
  const [data] = useState<WithdrawalsData>(withdrawData as WithdrawalsData);
  const [selectedMethod, setSelectedMethod] =
    useState<WithdrawalMethodType | null>(
      data.withdrawalMethods.find((method) => method.id === "bank_transfer") ||
        null,
    );
  const [isLoading, setIsLoading] = useState(false);

  const handleSelectMethod = (method: WithdrawalMethodType) => {
    setSelectedMethod(method);
    toast.info(`Selected ${method.name}`, {
      description: `Processing time: ${method.processingTime}`,
    });
  };

  const handleWithdrawalSubmit = async (formData: WithdrawalFormData) => {
    setIsLoading(true);

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Here you would typically make an API call to initiate the withdrawal
      console.log("Initiating withdrawal:", formData);

      toast.success("Withdrawal initiated successfully!", {
        description: `${formData.amount} sGHS withdrawal via ${formData.provider} is being processed`,
      });

      // Reset form
      setSelectedMethod(null);
    } catch (error) {
      toast.error("Failed to initiate withdrawal", {
        description:
          "Please try again or contact support if the issue persists.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewAllWithdrawals = () => {
    toast.info("View All Withdrawals", {
      description: "Complete withdrawal history page coming soon",
    });
  };

  return (
    <div className="@container/main flex flex-col gap-6">
      <div className="flex justify-center">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-4 w-full max-w-6xl">
          {/* Withdrawal Methods */}
          <div className="lg:col-span-1">
            <WithdrawalMethods
              methods={data.withdrawalMethods}
              selectedMethod={selectedMethod?.id || null}
              onSelectMethod={handleSelectMethod}
            />
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <WithdrawalForm
              selectedMethod={selectedMethod}
              userInfo={data.userInfo}
              onSubmit={handleWithdrawalSubmit}
              isLoading={isLoading}
            />

            {/* <WithdrawalHistory
              withdrawals={data.recentWithdrawals}
              onViewAll={handleViewAllWithdrawals}
            /> */}
          </div>
        </div>
      </div>
    </div>
  );
}
