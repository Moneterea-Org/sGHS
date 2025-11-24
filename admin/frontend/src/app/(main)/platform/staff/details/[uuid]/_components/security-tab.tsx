"use client";

import { useState } from "react"; // 👈 Import useState to manage dynamic state

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Staff } from "@/types/staff";

import { ChangePasswordDialog } from "./change-password-dialog";
import { DisableMfaDialog } from "./disable-mfa-dialog";
import { EnableMfaDialog } from "./enable-mfa-dialog";
import ResetPasswordDialog from "./reset-password-dialog";
// Import the new dialog

interface SecurityTabProps {
  securityInfo: Staff["securityInfo"];
  staffId: string;
}

export function SecurityTab({ securityInfo, staffId }: SecurityTabProps) {
  // Use local state to track MFA status, allowing the dialog to update the UI immediately
  const [isMfaEnabled, setIsMfaEnabled] = useState(
    securityInfo.twoFactorEnabled
  );

  // Function to pass to the dialog to update state upon successful enabling
  const handleMfaEnabled = () => {
    setIsMfaEnabled(true);
  };

  // Function to pass to the dialog to update state upon successful disabling
  const handleMfaDisabled = () => {
    setIsMfaEnabled(false);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Security Information</CardTitle>
        <div className="flex space-x-4 items-center">
          <ChangePasswordDialog />
          <ResetPasswordDialog staffId={staffId} />

          {/* -------------------------------------------------------- */}
          {/* MFA Enable/Disable Button */}
          {/* -------------------------------------------------------- */}
          {!isMfaEnabled ? (
            <EnableMfaDialog onMfaEnabled={handleMfaEnabled} />
          ) : (
            <DisableMfaDialog onMfaDisabled={handleMfaDisabled} />
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="font-medium mb-2">Two-Factor Authentication</h4>
            <Badge
              className={
                isMfaEnabled
                  ? "bg-green-100 text-green-800 hover:bg-green-100" // Use local state
                  : "bg-red-100 text-red-800 hover:bg-red-100"
              }
            >
              {isMfaEnabled ? "Enabled" : "Disabled"}
            </Badge>
          </div>
          {/* ... other security fields remain the same ... */}

          <div>
            <h4 className="font-medium mb-2">Account Status</h4>
            <Badge
              className={
                securityInfo.accountLocked
                  ? "bg-red-100 text-red-800"
                  : "bg-green-100 text-green-800"
              }
            >
              {securityInfo.accountLocked ? "Locked" : "Active"}
            </Badge>
          </div>
          <div>
            <h4 className="font-medium mb-2">Last Password Change</h4>
            <p className="text-sm text-muted-foreground">
              {securityInfo.lastPasswordChange
                ? new Date(securityInfo.lastPasswordChange).toLocaleDateString(
                    "en-US"
                  )
                : "N/A"}
            </p>
          </div>
          <div>
            <h4 className="font-medium mb-2">Password Expiry</h4>
            <p className="text-sm text-muted-foreground">
              {securityInfo.passwordExpiry
                ? new Date(securityInfo.passwordExpiry).toLocaleDateString(
                    "en-US"
                  )
                : "N/A"}
            </p>
          </div>
          <div>
            <h4 className="font-medium mb-2">Failed Login Attempts</h4>
            <p className="text-sm text-muted-foreground">
              {securityInfo.failedLoginAttempts}
            </p>
          </div>
          <div>
            <h4 className="font-medium mb-2">Security Questions</h4>
            <p className="text-sm text-muted-foreground">
              {securityInfo.securityQuestions} configured
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
