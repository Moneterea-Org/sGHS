import {
  Activity,
  AlertTriangle,
  Banknote,
  FileText,
  Gem,
  Lock,
  type LucideIcon,
  Settings,
  Shield,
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
  /** Nested subitems (subitem-in-subitem) */
  subItems?: NavSubItem[];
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
    label: "Transactions",
    items: [
      {
        title: "Deposits",
        url: "/platform/payments",
        icon: Banknote,
        comingSoon: false,
        subItems: [
          {
            title: "Pending",
            url: "/platform/transactions/pending",
            newTab: false,
          },
          {
            title: "Completed",
            url: "/platform/transactions/completed",
            newTab: false,
          },
        ],
      },
      {
        title: "Mints",
        url: "/platform/mints",
        icon: Gem,
        comingSoon: false,
        subItems: [
          {
            title: "Requests",
            url: "/platform/mints/initiated",
            newTab: false,
          },
          {
            title: "Pending",
            url: "/platform/mints/pending",
            newTab: false,
          },
          {
            title: "Failed",
            url: "/platform/mints/failed",
            newTab: false,
          },
          {
            title: "Completed",
            url: "/platform/mints/completed",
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
            title: "Burns",
            url: "/platform/redemptions/burns",
            newTab: false,
          },
          {
            title: "Failed",
            url: "/platform/redemptions/failed",
            newTab: false,
          },
          // {
          //   title: "Burned",
          //   url: "/platform/redemptions/burned",
          //   newTab: false,
          // },
          // {
          //   title: "Completed",
          //   url: "/platform/redemptions/completed",
          //   newTab: false,
          // },
        ],
      },
      {
        title: "Withdrawals",
        url: "/platform/withdrawals",
        icon: Banknote,
        comingSoon: false,
        subItems: [
          {
            title: "Payout",
            url: "/platform/withdrawals/payout",
            newTab: false,
          },
          {
            title: "Completed",
            url: "/platform/withdrawals/completed",
            newTab: false,
          },
        ],
      },
    ],
  },
  {
    id: 2,
    label: "Compliance & Risk",
    items: [
      {
        title: "KYC/KYB",
        url: "/platform/compliance-risk/overview",
        newTab: false,
        subItems: [
          {
            title: "Overview",
            url: "/platform/compliance-risk/kyc-kyb/overview",
            newTab: false,
          },
          {
            title: "Pending",
            url: "/platform/compliance-risk/kyc-kyb/pending",
            newTab: false,
          },
          {
            title: "Approved",
            url: "/platform/compliance-risk/kyc-kyb/approved",
            newTab: false,
          },
          {
            title: "Failed",
            url: "/platform/compliance-risk/kyc-kyb/failed",
            newTab: false,
          },
        ],
      },
    ],
  },
  {
    id: 3,
    label: "Frontend",
    items: [
      {
        title: "Clients",
        url: "/platform/clients",
        icon: Users,
        comingSoon: false,
      },
    ],
  },
  {
    id: 4,
    label: "Platform & Governance",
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
      {
        title: "Reconciliation",
        url: "/platform/reconciliation",
        icon: Activity,
        comingSoon: false,
      },
    ],
  },
  {
    id: 5,
    label: "Configuration",
    items: [
      {
        title: "Platform Settings",
        url: "/platform/settings",
        icon: Settings,
        comingSoon: false,
      },
      {
        title: "Emergency Control",
        url: "/platform/emergency-control",
        icon: Shield,
        comingSoon: false,
      },
      {
        title: "Incident Control",
        url: "/platform/incident-control",
        icon: AlertTriangle,
        comingSoon: false,
      },
    ],
  },
];
