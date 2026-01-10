import {
  Users,
  Lock,
  type LucideIcon,
  FileText,
  UserCheck,
  Banknote,
  Gem,
  Wallet,
  FileEdit,
  UserCog,
  Settings,
  Network,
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
    label: "Platform",
    items: [
      {
        title: "Staff",
        url: "/platform/staff",
        icon: Users,
        comingSoon: false,
      },
      {
        title: "Access Control",
        url: "/platform/access-control",
        icon: Lock,
        comingSoon: false,
        subItems: [
          {
            title: "Overview",
            url: "/platform/access-control/overview",
            newTab: false,
          },
          {
            title: "Roles",
            url: "/platform/access-control/roles",
            newTab: false,
          },
          {
            title: "Permissions",
            url: "/platform/access-control/permissions",
            newTab: false,
          },
        ],
      },
      // {
      //   title: "Calendar",
      //   url: "/platform/calendar",
      //   icon: Calendar,
      //   comingSoon: false,
      // },
      {
        title: "Audit Logs",
        url: "/platform/audit-logs",
        icon: FileText,
        comingSoon: false,
      },
    ],
  },
  {
    id: 2,
    label: "Management",
    items: [
      {
        title: "Deposit",
        url: "/platform/management/deposit",
        icon: Banknote,
        comingSoon: false,
      },
      {
        title: "Mint",
        url: "/platform/management/mint",
        icon: Gem,
        comingSoon: false,
      },
      {
        title: "Redeem",
        url: "/platform/management/redeem",
        icon: Wallet,
        comingSoon: false,
      },
      {
        title: "Tier",
        url: "/platform/management/tier",
        icon: UserCog,
        comingSoon: false,
      },
      {
        title: "Content",
        url: "/platform/management/content",
        icon: FileEdit,
        comingSoon: false,
      },
      {
        title: "Blockchain",
        url: "/platform/management/blockchain",
        icon: Network,
        comingSoon: false,
        subItems: [
          {
            title: "Wallet Setup",
            url: "/platform/management/blockchain/wallet-setup",
            newTab: false,
          },
        ],
      },
    ],
  },
  {
    id: 3,
    label: "Transactions",
    items: [
      {
        title: "Payments",
        url: "/platform/payments",
        icon: Banknote,
        comingSoon: false,
        subItems: [
          {
            title: "Pending",
            url: "/platform/payments/pending-deposits",
            newTab: false,
          },
        ],
      },
      {
        title: "Redemptions",
        url: "/platform/redemptions",
        icon: Wallet,
        comingSoon: false,
        subItems: [
          {
            title: "Initiated",
            url: "/platform/redemptions/initiated",
            newTab: false,
          },
          {
            title: "Pending",
            url: "/platform/redemptions/pending",
            newTab: false,
          },
          {
            title: "Failed",
            url: "/platform/redemptions/failed",
            newTab: false,
          },
        ],
      },
    ],
  },
  {
    id: 4,
    label: "Frontend",
    items: [
      {
        title: "Clients",
        url: "/platform/frontend/clients",
        icon: Users,
        comingSoon: false,
      },
      {
        title: "KYC/AML",
        url: "/platform/frontend/kyc-aml",
        icon: UserCheck,
        comingSoon: false,
        subItems: [
          {
            title: "Overview",
            url: "/platform/frontend/kyc-aml/overview",
            newTab: false,
          },
          {
            title: "Pending",
            url: "/platform/frontend/kyc-aml/pending-verifications",
            newTab: false,
          },
          {
            title: "Approved",
            url: "/platform/frontend/kyc-aml/approved-verifications",
            newTab: false,
          },
          {
            title: "Failed",
            url: "/platform/frontend/kyc-aml/failed-verifications",
            newTab: false,
          },
        ],
      },
    ],
  },
  {
    id: 5,
    label: "Settings",
    items: [
      {
        title: "General",
        url: "/platform/settings",
        icon: Settings,
      },
    ],
  },
];
