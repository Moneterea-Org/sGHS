export interface BackendPermission {
  id: string;
  name: string;
  description: string;
  resource: string;
  action: string;
  category: string;
  riskLevel: string;
  isNew: boolean;
}
