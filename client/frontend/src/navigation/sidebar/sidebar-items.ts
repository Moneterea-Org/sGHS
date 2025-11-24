import {
  LayoutDashboard,
  type LucideIcon,
  ArrowDown,
  Send,
  HandCoins,
  Banknote,
  Wallet,
  Gem,
  FileText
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
        // hasTooltip: true,
        // tooltipMessage: "This allows you to add funds <br> to your sGHS Virtual Account.",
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
        url: "/platform/stats/transaction-history",
        icon: FileText,
      },
      { 
        title: "Mints",
        url: "/platform/stats/mint-history",
        icon: FileText,
        comingSoon: true,
      },
      {
        title: "Redemptions",
        url: "/platform/stats/redemption-history",
        icon: FileText,
        comingSoon: true,
      },
    ],
  },
  // {
  //   id: 3,
  //   label: "Crypto Transfers",
  //   items: [
  //     {
  //       title: "Send",
  //       url: "/platform/send",
  //       icon: Send,
  //     },
  //     {
  //       title: "Receive",
  //       url: "/platform/receive",
  //       icon: HandCoins,
  //     },
  //   ],
  // },
];
