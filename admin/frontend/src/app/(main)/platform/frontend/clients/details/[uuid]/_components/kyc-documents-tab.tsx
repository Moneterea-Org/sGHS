import { Download } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface KycDocumentsTabProps {
  kycDocuments: Array<{
    id: string;
    name: string;
    fileType: string;
    fileSize: string;
    uploadDate: string;
    status: string;
  }>;
}

export function KycDocumentsTab({ kycDocuments }: KycDocumentsTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>KYC Documents</CardTitle>
        <CardDescription>
          Identity verification documents and compliance checks
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {kycDocuments.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between p-3 rounded-lg border"
            >
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                  <span className="text-xs">📄</span>
                </div>
                <div>
                  <div className="text-sm font-medium">{doc.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {doc.fileType} • {doc.fileSize} • Uploaded{" "}
                    {new Date(doc.uploadDate).toLocaleDateString("en-US")}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  className={
                    doc.status === "verified"
                      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                      : doc.status === "pending"
                        ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                        : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                  }
                >
                  {doc.status}
                </Badge>
                <Button variant="ghost" size="sm">
                  <Download className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
