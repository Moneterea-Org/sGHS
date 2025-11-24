"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

import {
  Shield,
  AlertCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { MultistepKYCForm } from "./multistep-form";
import { type KYCFormData } from "./schema";
import { UsersResponseDto } from "@/types/users";

// User type matching the API response from /auth/me
interface UserDetails {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  kycStatus?: string | null;
  type?: string;
  profileImage?: { url?: string };
  [key: string]: any; // Allow other fields
}

interface KYCPageClientProps {
  user: UserDetails;
}

export function KYCPageClient({ user }: KYCPageClientProps) {
  const [kycStatus, setKycStatus] = useState<
    "not_started" | "in_progress" | "under_review" | "approved" | "rejected"
  >("not_started");
  const [submittedData, setSubmittedData] = useState<KYCFormData | null>(null);

  // Update KYC status when user data is available
  useEffect(() => {
    if (user) {
      // Map user.kycStatus (from API: PENDING, VERIFIED, REJECTED, etc.) to component status
      const status = user.kycStatus?.toUpperCase();
      if (status === "VERIFIED" || status === "APPROVED") {
        setKycStatus("approved");
      } else if (status === "PENDING" || status === "IN_PROGRESS") {
        setKycStatus("in_progress");
      } else if (status === "REVIEW" || status === "UNDER_REVIEW") {
        setKycStatus("under_review");
      } else if (status === "REJECTED") {
        setKycStatus("rejected");
      } else {
        // Default to "not_started" if undefined, null, or unknown
        setKycStatus("not_started");
      }
    }
  }, [user]);

  // Handle KYC submission success - redirect to verification page
  const handleKYCSubmitSuccess = (data: KYCFormData) => {
    setSubmittedData(data);
    setKycStatus("in_progress");
  };


  const getStatusBadge = () => {
    switch (kycStatus) {
      case "not_started":
        return <Badge variant="outline">Not Started</Badge>;
      case "in_progress":
        return (
          <Badge variant="secondary" className="bg-primary/10 text-primary">
            In Progress
          </Badge>
        );
      case "under_review":
        return (
          <Badge variant="secondary" className="bg-primary/80 text-primary">
            Under Review
          </Badge>
        );
      case "approved":
        return (
          <Badge variant="default" className="bg-secondary/80 text-secondary-foreground">
            Approved
          </Badge>
        );
      case "rejected":
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  return (
    <div className="@container/main flex flex-col gap-6">
      {/* Page Header */}
      <div className="mx-6 mt-4 text-center">
        <h1 className="text-2xl font-bold">KYC Verification</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Complete your Know Your Customer verification to access all platform features
        </p>
        {user && (
          <p className="text-xs text-muted-foreground mt-2">
            Account: {user.email}
          </p>
        )}
      </div>


      {/* Main Content - Only show form for not_started */}
      {kycStatus === "not_started" || kycStatus === "in_progress" ? (
        <div className="flex justify-center">
          <MultistepKYCForm
            user={user as UsersResponseDto}
            onSubmit={handleKYCSubmitSuccess}
          />
        </div>
      ) : (
        <div className="flex justify-center">
          <Card className="w-full max-w-3xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-yellow-500" />
                Verification In Progress
              </CardTitle>
              <CardDescription>
                Your KYC application has been submitted. Please visit the verification page to track your status.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Current Status:
                  </p>
                  {getStatusBadge()}
                </div>
                <div className="pt-2">
                  <Link
                    href="/platform/kyc/verification"
                    className="inline-flex items-center text-sm text-primary hover:underline font-medium"
                  >
                    View Verification Status →
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Compliance Notice */}
      <div className="flex justify-center px-6 pb-6">
        <Alert className="max-w-3xl w-full">
          <Shield className="h-4 w-4" />
          <AlertDescription className="text-sm">
            <strong>Compliance Notice:</strong> sGHS operates under strict
            regulatory compliance with the Bank of Ghana (BoG) and international
            AML/CTF standards. All KYC information is encrypted and stored
            securely. For questions about the verification process, contact our
            compliance team at compliance@sghs.so.
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}

