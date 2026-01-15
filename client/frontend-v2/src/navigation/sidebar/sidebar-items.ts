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
  items: NavMainItem[];
}

export const sidebarItems: NavGroup[] = [
  {
    id: 1,
    label: "Wallet",
    items: [
      {
        title: "Add Funds",
        url: "#",
        icon: Banknote,
        subItems: [
          { title: "Via Bank", url: "/platform/deposit/bank" },
          { title: "Via Mobile Money", url: "/platform/deposit/mobile-money" },
        ],
      },
      {
        title: "Redeem",
        url: "/platform/redeem",
        icon: Wallet,
      },
      {
        title: "Mint",
        url: "/platform/mint",
        icon: Gem,  
        // tooltipMessage: "This allows you to mint sGHS tokens.",
      },
    ],
  },
  {
    id: 2,
    label: "Stats History",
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
