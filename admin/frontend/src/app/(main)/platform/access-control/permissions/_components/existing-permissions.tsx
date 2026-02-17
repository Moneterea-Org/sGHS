"use client";

import { useState } from "react";

import { AlertTriangle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PermissionResponseDto } from "@/types/access-control";

interface ExistingPermissionsProps {
  availablePermissions: PermissionResponseDto[];
  selectedPermissions: string[];
  onPermissionToggle: (permissionId: string) => void;
  onSelectAll: () => void;
}

export function ExistingPermissions({
  availablePermissions,
  selectedPermissions,
  onPermissionToggle,
  onSelectAll,
}: ExistingPermissionsProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterResource, setFilterResource] = useState("all");
  const [filterRiskLevel, setFilterRiskLevel] = useState("all");

  const resources = Array.from(
    new Set(availablePermissions.map((p) => p.resource))
  );
  const riskLevels: Array<"Low" | "Medium" | "High"> = [
    "Low",
    "Medium",
    "High",
  ];

  const filteredPermissions = availablePermissions.filter((permission) => {
    const matchesSearch =
      permission.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (permission.description?.toLowerCase() ?? "").includes(
        searchTerm.toLowerCase()
      ) ||
      permission.value.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesResource =
      filterResource === "all" || permission.resource === filterResource;
    const matchesRiskLevel =
      filterRiskLevel === "all" || permission.riskLevel === filterRiskLevel;

    return matchesSearch && matchesResource && matchesRiskLevel;
  });

  const isAllSelected =
    selectedPermissions.length === availablePermissions.length;
  const isIndeterminate =
    selectedPermissions.length > 0 &&
    selectedPermissions.length < availablePermissions.length;

  const getRiskVariant = (riskLevel: string) => {
    switch (riskLevel) {
      case "High":
        return "destructive";
      case "Medium":
        return "default";
      case "Low":
        return "secondary";
      default:
        return "secondary";
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Available Permissions</h3>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">
            {selectedPermissions.length} selected
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={onSelectAll}
            className="h-8"
          >
            {isAllSelected ? "Deselect All" : "Select All"}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="search">Search Permissions</Label>
          <Input
            id="search"
            placeholder="Search by name or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="resource-filter">Resource</Label>
          <Select value={filterResource} onValueChange={setFilterResource}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Resources</SelectItem>
              {resources.map((resource) => (
                <SelectItem key={resource} value={resource}>
                  {resource?.replace("_", " ") || resource}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="risk-filter">Risk Level</Label>
          <Select value={filterRiskLevel} onValueChange={setFilterRiskLevel}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Risk Levels</SelectItem>
              {riskLevels.map((risk) => (
                <SelectItem key={risk} value={risk}>
                  {risk}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Select All Checkbox */}
      <div className="flex items-center space-x-2 p-3 border rounded-lg bg-muted/30">
        <Checkbox
          id="select-all"
          checked={isAllSelected}
          ref={(el) => {
            if (el instanceof HTMLInputElement) {
              el.indeterminate = isIndeterminate;
            }
          }}
          onCheckedChange={onSelectAll}
        />
        <label htmlFor="select-all" className="flex-1 cursor-pointer">
          <div className="font-medium">Select All Available Permissions</div>
          <div className="text-sm text-muted-foreground">
            {availablePermissions.length} permissions available
          </div>
        </label>
      </div>

      {/* Permissions List */}
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {filteredPermissions.map((permission) => (
          <Card key={permission.id} className="p-3">
            <CardContent className="p-0">
              <div className="flex items-start space-x-3">
                <Checkbox
                  id={permission.id}
                  checked={selectedPermissions.includes(permission.id)}
                  onCheckedChange={() => onPermissionToggle(permission.id)}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <label
                      htmlFor={permission.id}
                      className="font-medium cursor-pointer"
                    >
                      {permission.name}
                    </label>
                    <Badge
                      variant={getRiskVariant(permission.riskLevel)}
                      className="text-xs"
                    >
                      {permission.riskLevel}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    {permission.description ?? "No description"}
                  </p>
                  <div className="flex gap-2 flex-wrap">
                    <Badge variant="outline" className="text-xs">
                      {permission.value}
                    </Badge>
                    <Badge variant="outline" className="text-xs capitalize">
                      {permission.resource?.replace("_", " ") || "N/A"}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {permission.action}
                    </Badge>
                    {permission.category && (
                      <Badge variant="outline" className="text-xs">
                        {permission.category}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredPermissions.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
          <p>No permissions found matching your criteria</p>
        </div>
      )}
    </div>
  );
}
