import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SecurityTabProps {
  securityInfo: {
    twoFactorEnabled: boolean;
    biometricEnabled: boolean;
    backupPhrase: string;
    failedLoginAttempts: number;
    deviceTrust: Array<{
      deviceId: string;
      deviceName: string;
      lastUsed: string;
      trusted: boolean;
    }>;
  };
}

export function SecurityTab({ securityInfo }: SecurityTabProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Security Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">
              Two-Factor Authentication
            </span>
            <Badge
              className={
                securityInfo.twoFactorEnabled
                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                  : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
              }
            >
              {securityInfo.twoFactorEnabled ? "Enabled" : "Disabled"}
            </Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">
              Biometric Authentication
            </span>
            <Badge
              className={
                securityInfo.biometricEnabled
                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                  : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
              }
            >
              {securityInfo.biometricEnabled ? "Enabled" : "Disabled"}
            </Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Backup Phrase</span>
            <Badge
              className={
                securityInfo.backupPhrase === "secured"
                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                  : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
              }
            >
              {securityInfo.backupPhrase === "secured"
                ? "Secured"
                : "Not Secured"}
            </Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">
              Failed Login Attempts
            </span>
            <span className="text-sm">{securityInfo.failedLoginAttempts}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Trusted Devices</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {securityInfo.deviceTrust.map((device) => (
              <div
                key={device.deviceId}
                className="flex items-center justify-between p-2 rounded border"
              >
                <div>
                  <div className="text-sm font-medium">{device.deviceName}</div>
                  <div className="text-xs text-muted-foreground">
                    Last used:{" "}
                    {new Date(device.lastUsed).toLocaleDateString("en-US")}
                  </div>
                </div>
                <Badge
                  className={
                    device.trusted
                      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                      : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                  }
                >
                  {device.trusted ? "Trusted" : "Untrusted"}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
