"use client";

import {
  FileText,
  ExternalLink,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface Document {
  name: string;
  status: "pending" | "verified" | "rejected" | "expired";
  uploadedAt?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  url?: string;
}

interface DocumentStatusProps {
  documents: Document[];
}

export function DocumentStatus({ documents }: DocumentStatusProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "verified":
        return "text-green-600 bg-green-50 dark:bg-green-950/20";
      case "rejected":
        return "text-red-600 bg-red-50 dark:bg-red-950/20";
      case "expired":
        return "text-yellow-600 bg-yellow-50 dark:bg-yellow-950/20";
      default:
        return "text-gray-600 bg-gray-50 dark:bg-gray-950/20";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Document Status
        </CardTitle>
        <CardDescription>
          Status of uploaded documents and verification progress
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {documents.length > 0 ? (
          documents.map((doc, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-3 border rounded-lg"
            >
              <div className="flex items-center gap-3 flex-1">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm">{doc.name}</p>
                    {doc.url && (
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:text-primary/80 transition-colors"
                        title="View document"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                  {doc.uploadedAt && (
                    <p className="text-xs text-muted-foreground">
                      Uploaded: {new Date(doc.uploadedAt).toLocaleDateString()}
                    </p>
                  )}
                  {doc.verifiedAt && (
                    <p className="text-xs text-muted-foreground">
                      Verified: {new Date(doc.verifiedAt).toLocaleDateString()}
                    </p>
                  )}
                  {doc.rejectionReason && (
                    <p className="text-xs text-red-600 mt-1">{doc.rejectionReason}</p>
                  )}
                </div>
              </div>
              <Badge className={`${getStatusColor(doc.status)} border-0`}>
                {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
              </Badge>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="mx-auto h-12 w-12 mb-4 opacity-50" />
            <p>No documents available</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

