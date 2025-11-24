import {
  Shield,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  BugOff,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";

export const getActionColor = (action: string) => {
  const actionLower = action.toLowerCase();
  switch (actionLower) {
    case "view":
    case "read":
      return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
    case "create":
    case "add":
      return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
    case "edit":
    case "update":
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
    case "delete":
    case "remove":
      return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
    case "investigate":
      return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300";
    case "verify":
    case "approve":
      return "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300";
    case "assess":
    case "review":
      return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300";
    case "export":
      return "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-300";
    case "admin":
      return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
    case "backup":
      return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300";
    case "access":
      return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    default:
      return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
  }
};

export const getStatusColor = (status: string) => {
  switch (status) {
    case "Active":
      return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
    case "Critical":
      return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
    case "Deprecated":
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
    case "Inactive":
      return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    case "Pending":
      return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
    default:
      return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
  }
};

export const StatusBadge = ({ status }: { status: string }) => (
  <Badge className={getStatusColor(status)}>
    {getStatusIcon(status)}
    <span className="ml-1">{status}</span>
  </Badge>
);

export const getStatusIcon = (status: string) => {
  switch (status.toLowerCase()) {
    case "active":
      return <CheckCircle className="h-4 w-4 text-green-600" />;
    case "inactive":
      return <XCircle className="h-4 w-4 text-gray-600" />;
    case "deprecated":
      return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
    case "critical":
      return <AlertTriangle className="h-4 w-4 text-red-600" />;
    default:
      return <Shield className="h-4 w-4 text-gray-600" />;
  }
};

export const getRiskColor = (riskLevel: string) => {
  switch (riskLevel) {
    case "Low":
      return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
    case "Medium":
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
    case "High":
      return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
    default:
      return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
  }
};
