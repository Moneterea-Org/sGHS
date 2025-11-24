"use client";

import { useState } from "react";

import { Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PermissionMinimalDto } from "@/types/access-control";

interface PermissionsListProps {
  permissions: PermissionMinimalDto[];
}

export function PermissionsList({ permissions }: PermissionsListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedResource, setSelectedResource] = useState("all");

  const resources = Array.from(new Set(permissions.map((p) => p.resource)));

  const filteredPermissions = permissions.filter((permission) => {
    const matchesSearch =
      permission.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      permission.value.toLowerCase().includes(searchTerm.toLowerCase()) ||
      permission.resource.toLowerCase().includes(searchTerm.toLowerCase()) ||
      permission.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (permission.description?.toLowerCase() ?? "").includes(searchTerm.toLowerCase());

    const matchesResource =
      selectedResource === "all" || permission.resource === selectedResource;

    return matchesSearch && matchesResource;
  });

  const getActionColor = (action: string) => {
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
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Permissions</CardTitle>
        <CardDescription>
          All permissions assigned to this role ({permissions.length} total)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search and Filter */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search permissions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={selectedResource === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedResource("all")}
            >
              All
            </Button>
            {resources.map((resource) => (
              <Button
                key={resource}
                variant={selectedResource === resource ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedResource(resource)}
                className="capitalize"
              >
                {resource.replace("_", " ")}
              </Button>
            ))}
          </div>
        </div>

        {/* Permissions List */}
        <div className="space-y-3">
          {filteredPermissions.map((permission) => (
            <div
              key={permission.id}
              className="flex items-start justify-between p-4 border rounded-lg"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-medium">{permission.name}</h4>
                  <Badge variant="outline" className="text-xs">
                    {permission.value}
                  </Badge>
                </div>
                {permission.description && (
                  <p className="text-sm text-muted-foreground">
                    {permission.description}
                  </p>
                )}
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className={getActionColor(permission.action)}>
                    {permission.action}
                  </Badge>
                  <span className="text-xs text-muted-foreground capitalize">
                    {permission.resource.replace("_", " ")}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredPermissions.length === 0 && (
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              No permissions found matching your criteria.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}