import { Shield, Users, Key, CheckCircle, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { AccessControlItem } from "@/types/access-control";

const getStatusIcon = (status: string) => {
  switch (status) {
    case "Active":
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    case "Inactive":
      return <XCircle className="h-4 w-4 text-gray-500" />;
    default:
      return <XCircle className="h-4 w-4 text-gray-500" />;
  }
};

const getTypeIcon = (type: string) => {
  switch (type) {
    case "Role":
      return <Shield className="h-5 w-5 text-blue-500" />;
    case "Permission":
      return <Key className="h-5 w-5 text-purple-500" />;
    case "User Assignment":
      return <Users className="h-5 w-5 text-green-500" />;
    default:
      return <Shield className="h-5 w-5 text-gray-500" />;
  }
};

const getStatusVariant = (
  status: string
): "default" | "secondary" | "outline" | "destructive" => {
  switch (status) {
    case "Active":
      return "default";
    case "Inactive":
      return "secondary";
    default:
      return "secondary";
  }
};

export function AccessControlViewer({ item }: { item: AccessControlItem }) {
  const isMobile = useIsMobile();

  // Generate description based on item type
  const getDescription = () => {
    switch (item.type) {
      case "Role":
        return `A role with ${item.permissionCount ?? 0} permissions assigned to ${item.staffCount ?? 0} staff members`;
      case "Permission":
        return `${item.riskLevel ?? "Standard"} risk permission in the ${item.category ?? "General"} category`;
      case "User Assignment":
        return `${item.staffName} assigned to ${item.roleName}`;
      default:
        return "Access control item";
    }
  };

  return (
    <Drawer direction={isMobile ? "bottom" : "right"}>
      <DrawerTrigger asChild>
        <Button variant="link" className="text-foreground w-fit px-0 text-left">
          {item.name}
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader className="gap-1">
          <div className="flex items-center gap-2">
            {getTypeIcon(item.type)}
            <DrawerTitle>{item.name}</DrawerTitle>
          </div>
          <DrawerDescription>{getDescription()}</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
          {/* Status and Type Cards */}
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Status</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center gap-2">
                  {getStatusIcon(item.status)}
                  <Badge
                    variant={getStatusVariant(item.status)}
                    className="capitalize"
                  >
                    {item.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Type</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center gap-2">
                  {getTypeIcon(item.type)}
                  <Badge variant="outline" className="capitalize">
                    {item.type}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          <Separator />

          {/* Details Form */}
          <form className="flex flex-col gap-4">
            <div className="flex flex-col gap-3">
              <Label htmlFor="name">Name</Label>
              <Input id="name" defaultValue={item.name} disabled />
            </div>

            {/* Show different fields based on item type */}
            {item.type === "Role" && (
              <>
                <div className="flex flex-col gap-3">
                  <Label htmlFor="roleType">Role Type</Label>
                  <Input id="roleType" defaultValue={item.roleType} disabled />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-3">
                    <Label htmlFor="permissionCount">Permission Count</Label>
                    <Input
                      id="permissionCount"
                      defaultValue={item.permissionCount?.toString() ?? "0"}
                      type="number"
                      disabled
                    />
                  </div>
                  <div className="flex flex-col gap-3">
                    <Label htmlFor="staffCount">Staff Count</Label>
                    <Input
                      id="staffCount"
                      defaultValue={item.staffCount?.toString() ?? "0"}
                      type="number"
                      disabled
                    />
                  </div>
                </div>
              </>
            )}

            {item.type === "Permission" && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-3">
                    <Label htmlFor="category">Category</Label>
                    <Input
                      id="category"
                      defaultValue={item.category}
                      disabled
                    />
                  </div>
                  <div className="flex flex-col gap-3">
                    <Label htmlFor="riskLevel">Risk Level</Label>
                    <Input
                      id="riskLevel"
                      defaultValue={item.riskLevel}
                      disabled
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <Label htmlFor="usageCount">Usage Count</Label>
                  <Input
                    id="usageCount"
                    defaultValue={item.usageCount?.toString() ?? "0"}
                    type="number"
                    disabled
                  />
                </div>
              </>
            )}

            {item.type === "User Assignment" && (
              <>
                <div className="flex flex-col gap-3">
                  <Label htmlFor="staffName">Staff Name</Label>
                  <Input
                    id="staffName"
                    defaultValue={item.staffName}
                    disabled
                  />
                </div>

                <div className="flex flex-col gap-3">
                  <Label htmlFor="roleName">Role Name</Label>
                  <Input id="roleName" defaultValue={item.roleName} disabled />
                </div>
              </>
            )}

            {/* Common fields */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-3">
                <Label htmlFor="resource">Resource</Label>
                <Input
                  id="resource"
                  defaultValue={item.resource ?? "N/A"}
                  disabled
                />
              </div>
              <div className="flex flex-col gap-3">
                <Label htmlFor="actions">Actions</Label>
                <Input
                  id="actions"
                  defaultValue={item.actions ?? "N/A"}
                  disabled
                />
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <Label htmlFor="assignedTo">Assigned To</Label>
              <Input
                id="assignedTo"
                defaultValue={item.assignedTo ?? "N/A"}
                disabled
              />
            </div>

            <div className="flex flex-col gap-3">
              <Label htmlFor="status">Status</Label>
              <Select defaultValue={item.status.toLowerCase()} disabled>
                <SelectTrigger id="status" className="w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </form>
        </div>
        <DrawerFooter>
          <DrawerClose asChild>
            <Button variant="outline">Close</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
