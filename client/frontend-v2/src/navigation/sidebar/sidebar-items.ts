import {
  Banknote,
  Calendar,
  FileText,
  Fingerprint,
  Gem,
  Kanban,
  Lock,
  type LucideIcon,
  Mail,
  MessageSquare,
  ReceiptText,
  Users,
  Wallet,
} from "lucide-react";

export interface NavSubItem {
  title: string;
  url: string;
  icon?: LucideIcon;
  comingSoon?: boolean;
  newTab?: boolean;
  isNew?: boolean;
}

export interface NavMainItem {
  title: string;
  url: string;
  icon?: LucideIcon;
  subItems?: NavSubItem[];
  comingSoon?: boolean;
  newTab?: boolean;
  isNew?: boolean;
}

export interface NavGroup {
  id: number;
  label?: string;
  /** Optional Tailwind class for the group label (e.g. "text-sm", "text-lg") to set custom font size */
  labelClassName?: string;
  items: NavMainItem[];
}

export const sidebarItems: NavGroup[] = [
  {
    id: 1,
    label: "Wallet",
    labelClassName: "text-lg",
    items: [
      // {
      //   title: "Add Funds",
      //   url: "#",
      //   icon: Banknote,
      //   subItems: [
      //     { title: "Via Bank", url: "/platform/deposit/bank" },
      //     { title: "Via Mobile Money", url: "/platform/deposit/mobile-money" },
      //   ],
      // },
      {
        title: "Mint",
        url: "/platform/mint",
        icon: Gem,  
        // tooltipMessage: "This allows you to mint sGHS tokens.",
      },
      {
        title: "Redeem",
        url: "/platform/redeem",
        icon: Wallet,
      },
      {
        title: "Withdrawals",
        url: "/platform/withdrawals",
        icon: Banknote,
        comingSoon: false,
        subItems: [
          {
            title: "Pending",
            url: "/platform/withdrawals/pending",
            newTab: false,
          },
          {
            title: "Completed",
            url: "/platform/withdrawals/completed",
            newTab: false,
          },
        ],
      }
    ],
  },
  {
    id: 2,
    label: "Transaction",
    labelClassName: "text-lg",
    items: [
      {
        title: "Deposits",
        url: "/platform/stats/deposits-history",
        icon: FileText,
      },
      {
        title: "Mints",
        url: "/platform/stats/mints-history",
        icon: Gem,
        comingSoon: false,
        subItems: [
          {
            title: "Pending",
            url: "/platform/stats/mints-history/pending",
            newTab: false,
          },
          {
            title: "Completed",
            url: "/platform/stats/mints-history/completed",
            newTab: false,
          },
        ],
      },
      {
        title: "Redemptions",
        url: "/platform/stats/redemptions-history",
        icon: Wallet,
        comingSoon: false,
      },
    ],
  },
];
