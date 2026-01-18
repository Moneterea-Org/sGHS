import { BankDepositFormClient } from "./_components/bank-deposit-form-client";

export default function BankDepositPage() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <BankDepositFormClient />
    </div>
  );
}
