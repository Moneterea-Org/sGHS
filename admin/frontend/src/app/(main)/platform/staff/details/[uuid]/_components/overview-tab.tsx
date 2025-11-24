"use client";

import { User, Mail, Phone, MapPin, Shield, TrendingUp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatPermissionName } from "@/lib/permission-utils";
import { Staff } from "@/types/staff";

interface OverviewTabProps {
  staffDetails: Staff;
  performanceMetrics: Staff["performanceMetrics"];
}

export function OverviewTab({
  staffDetails,
  performanceMetrics,
}: OverviewTabProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Personal Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{staffDetails.email}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{staffDetails.phone}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{staffDetails.address}</span>
            </div>
            <Separator />
            <div>
              <h4 className="font-medium text-sm mb-2">Emergency Contact</h4>
              {staffDetails.emergencyContact ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    {staffDetails.emergencyContact.name} (
                    {staffDetails.emergencyContact.relationship})
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {staffDetails.emergencyContact.phone}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No emergency contact provided.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Employment Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Employment Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Employee ID:</span>
                <p className="font-medium">
                  {staffDetails.employmentDetails.employeeId}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Hire Date:</span>
                <p className="font-medium">
                  {staffDetails.employmentDetails.hireDate
                    ? new Date(
                        staffDetails.employmentDetails.hireDate
                      ).toLocaleDateString("en-US")
                    : "N/A"}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Salary:</span>
                <p className="font-medium">
                  {staffDetails.employmentDetails.salary}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Contract:</span>
                <p className="font-medium">
                  {staffDetails.employmentDetails.contractType}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Location:</span>
                <p className="font-medium">
                  {staffDetails.employmentDetails.workLocation}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Performance Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {performanceMetrics.totalLogins}
              </div>
              <div className="text-sm text-muted-foreground">Total Logins</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {performanceMetrics.averageSessionDuration}
              </div>
              <div className="text-sm text-muted-foreground">Avg Session</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {performanceMetrics.tasksCompleted}
              </div>
              <div className="text-sm text-muted-foreground">
                Tasks Completed
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {performanceMetrics.complianceScore}%
              </div>
              <div className="text-sm text-muted-foreground">
                Compliance Score
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Permissions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Permissions & Access
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Role Information */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div>
              <p className="font-medium text-sm">Assigned Role</p>
              <p className="text-sm text-muted-foreground">
                {staffDetails.role?.name ?? "No role assigned"}
              </p>
            </div>
            <Badge
              variant={
                staffDetails.role?.type === "System" ? "default" : "secondary"
              }
            >
              {staffDetails.role?.type ?? "Custom"}
            </Badge>
          </div>

          {/* Permissions Grid */}
          <div>
            <p className="font-medium text-sm mb-3">
              Permissions ({staffDetails.role?.permissions.length ?? 0})
            </p>

            {staffDetails.role?.permissions &&
            staffDetails.role.permissions.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {staffDetails.role.permissions.map((permission) => (
                  <Badge
                    key={permission.id} // Use unique ID
                    variant="secondary"
                    className="text-xs px-2 py-1 hover:bg-secondary/80 transition-colors cursor-default"
                    title={permission.category} // Show category on hover
                  >
                    {formatPermissionName(permission.name)}
                  </Badge>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <Shield className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No permissions assigned</p>
              </div>
            )}
          </div>

          {/* Permission Summary */}
          {staffDetails.role?.permissions &&
            staffDetails.role.permissions.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t">
                <div className="text-center">
                  <div className="text-lg font-bold text-primary">
                    {
                      staffDetails.role.permissions.filter(
                        (p) => p.riskLevel === "High"
                      ).length
                    }
                  </div>
                  <div className="text-xs text-muted-foreground">High Risk</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-amber-600">
                    {
                      staffDetails.role.permissions.filter(
                        (p) => p.riskLevel === "Medium"
                      ).length
                    }
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Medium Risk
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-green-600">
                    {
                      staffDetails.role.permissions.filter(
                        (p) => p.riskLevel === "Low"
                      ).length
                    }
                  </div>
                  <div className="text-xs text-muted-foreground">Low Risk</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-blue-600">
                    {staffDetails.role.permissions.length}
                  </div>
                  <div className="text-xs text-muted-foreground">Total</div>
                </div>
              </div>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
