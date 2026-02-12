import {
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
} from "lucide-react";
import type { PendingWithdrawalStatus } from "@/lib/api/withdrawals";

export const pendingWithdrawalStatusConfig: Record<
  PendingWithdrawalStatus,
  { icon: typeof Clock; variant: "secondary" | "default" | "outline"; label: string }
> = {
  PENDING: { icon: Clock, variant: "secondary", label: "Pending" },
  AWAITING_SGHS: { icon: Loader2, variant: "secondary", label: "Awaiting sGHS" },
  SGHS_RECEIVED: { icon: CheckCircle2, variant: "default", label: "sGHS Received" },
  PENDING_APPROVAL: { icon: Clock, variant: "secondary", label: "Pending Approval" },
  APPROVED: { icon: CheckCircle2, variant: "default", label: "Approved" },
  BURNING: { icon: Flame, variant: "secondary", label: "Burning" },
  BURNED: { icon: Flame, variant: "default", label: "Burned" },
  PAYOUT_INITIATED: { icon: Loader2, variant: "secondary", label: "Payout Initiated" },
};
