"use client";

import { User, Mail, Phone, Calendar, MapPin, Shield, CheckCircle2, XCircle, Camera, Loader2, Wallet, CreditCard, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { useRef, useState } from "react";
import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getInitials } from "@/lib/utils";
import { useUserAccount } from "@/hooks/use-user-account";
import { UsersResponseDto } from "@/types/users";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { userAccountQueryKeys } from "@/hooks/use-user-account";

interface AccountInfoClientProps {
  initialUser?: UsersResponseDto;
}

export function AccountInfoClient({ initialUser }: AccountInfoClientProps) {
  const { data: user, isLoading, error } = useUserAccount(initialUser);
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Use query data if available, otherwise fall back to initial user
  const currentUser = user ?? initialUser;

  if (!currentUser) {
    if (isLoading) {
      return (
        <div className="container mx-auto max-w-5xl space-y-6 py-6">
          <div className="space-y-2">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-56" />
                </div>
                <div className="space-y-2 text-right">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-28" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-start gap-4">
                <Skeleton className="size-20 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-6 w-52" />
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <div className="min-w-[200px] space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-32" />
                </div>
              </div>
              <Separator />
              <div className="grid gap-6 md:grid-cols-3">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-44" />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
      <div className="container mx-auto max-w-5xl py-6">
        <Card>
          <CardContent className="py-6 text-center text-sm text-muted-foreground">
            {error ? "Failed to load account information." : "Account information is unavailable."}
          </CardContent>
        </Card>
      </div>
    );
  }

  const fullName = `${currentUser.firstName} ${currentUser.lastName}`.trim();
  const initials = getInitials(fullName);

  // Get the correct avatar URL - handle profileImage field
  const avatarUrl = currentUser.profileImage?.url ?? "";
  const normalizedKycStatus = currentUser.kycStatus
    ? String(currentUser.kycStatus).toUpperCase()
    : undefined;

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Invalid file type", {
        description: "Please select an image file",
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large", {
        description: "Please select an image under 5MB",
      });
      return;
    }

    setIsUploading(true);
    try {

      toast.success("Success", {
        description: "Profile image updated successfully",
      });

      // Invalidate and refetch user account data
      await queryClient.invalidateQueries({ queryKey: userAccountQueryKeys.account() });
    } catch (error: any) {
      toast.error("Upload failed", {
        description: error.message || "Failed to update profile image",
      });
    } finally {
      setIsUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="container mx-auto max-w-5xl space-y-6 py-6">
      {/* Page Header */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Account Info</h1>
        {/* <p className="text-muted-foreground">
          View your account information and verification status
        </p> */}
      </div>

      {/* Profile Overview Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Account Overview</CardTitle>
              <CardDescription>
                Your personal information and account details
              </CardDescription>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-muted-foreground">
                Account Created
              </p>
              <p className="text-base">
                {format(new Date(currentUser.createdAt), "MMM d, yyyy")}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Avatar and Basic Info */}
          <div className="flex items-start gap-4">
            <div className="relative">
              <Avatar className="size-20 border-2 border-primary/20">
                <AvatarImage
                  src={avatarUrl || undefined}
                  alt={fullName}
                />
                <AvatarFallback className="text-lg">{initials}</AvatarFallback>
              </Avatar>
              {/* Upload Button */}
              <Button
                size="icon"
                variant="secondary"
                className="absolute -bottom-1 -right-1 size-8 rounded-full shadow-md"
                onClick={handleImageClick}
                disabled={isUploading}
              >
                {isUploading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Camera className="size-4" />
                )}
              </Button>
              {/* Hidden File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
                aria-label="Upload profile image"
              />
            </div>
            <div className="flex-1 space-y-1">
              <h2 className="text-2xl font-semibold">{fullName}</h2>
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Mail className="size-4" />
                {currentUser.email}
              </p>
              <div className="flex items-center gap-2">
                <Badge variant={currentUser.status === "ACTIVE" ? "default" : "secondary"}>
                  {currentUser.status}
                </Badge>
                <Badge variant="outline" className="capitalize">
                  {currentUser.type}
                </Badge>
              </div>
            </div>
            {/* Last Login - Right Side */}
            <div className="min-w-[200px]">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">
                  Last Login
                </p>
                <p className="text-base">
                  {currentUser.lastLogin
                    ? format(new Date(currentUser.lastLogin), "MMM d, yyyy 'at' h:mm a")
                    : "Never"}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Personal Information Grid */}
          <div className="grid gap-6 md:grid-cols-3">
            {/* Name */}
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <User className="size-4" />
                Full Name
              </p>
              <p className="text-base">
                {currentUser.firstName} {currentUser.middleName && `${currentUser.middleName} `}{currentUser.lastName}
              </p>
            </div>

            {/* Email */}
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Mail className="size-4" />
                Email Address
              </p>
              <p className="text-base">{currentUser.email}</p>
            </div>

            {/* Phone */}
            {currentUser.phone ? (
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Phone className="size-4" />
                  Phone Number
                </p>
                <p className="text-base">{currentUser.phone}</p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Phone className="size-4" />
                  Phone Number
                </p>
                <p className="text-base text-muted-foreground">Not provided</p>
              </div>
            )}

            {/* Date of Birth */}
            {currentUser.dateOfBirth && (
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Calendar className="size-4" />
                  Date of Birth
                </p>
                <p className="text-base">
                  {format(new Date(currentUser.dateOfBirth), "MMMM d, yyyy")}
                </p>
              </div>
            )}

            {/* Gender */}
            {currentUser.gender && (
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">
                  Gender
                </p>
                <p className="text-base capitalize">{currentUser.gender}</p>
              </div>
            )}

            {/* Preferred Language */}
            {currentUser.preferredLanguage && (
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">
                  Preferred Language
                </p>
                <p className="text-base uppercase">{currentUser.preferredLanguage}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Address Information Card */}
      {(currentUser.addressLine1 || currentUser.city || currentUser.country) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="size-5" />
              Address Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {currentUser.addressLine1 && (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">
                    Address Line 1
                  </p>
                  <p className="text-base">{currentUser.addressLine1}</p>
                </div>
              )}

              {currentUser.addressLine2 && (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">
                    Address Line 2
                  </p>
                  <p className="text-base">{currentUser.addressLine2}</p>
                </div>
              )}

              {currentUser.city && (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">City</p>
                  <p className="text-base">{currentUser.city}</p>
                </div>
              )}

              {currentUser.state && (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">State</p>
                  <p className="text-base">{currentUser.state}</p>
                </div>
              )}

              {currentUser.postalCode && (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">
                    Postal Code
                  </p>
                  <p className="text-base">{currentUser.postalCode}</p>
                </div>
              )}

              {currentUser.country && (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">
                    Country
                  </p>
                  <p className="text-base">{currentUser.country}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* KYC and Security Status Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="size-5" />
            Verification & Security
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* KYC Status */}
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">
                KYC Status
              </p>
              <div className="flex items-center gap-2">
                {normalizedKycStatus === "APPROVED" || normalizedKycStatus === "VERIFIED" ? (
                  <>
                    <CheckCircle2 className="size-4 text-green-600" />
                    <span className="text-base font-medium text-green-600">
                      Verified
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="size-4 text-amber-600" />
                    <span className="text-base font-medium text-amber-600 capitalize">
                      {currentUser.kycStatus?.toLowerCase()}
                    </span>
                  </>
                )}
              </div>
              {currentUser.kycVerifiedAt && (
                <p className="text-xs text-muted-foreground">
                  Verified on {format(new Date(currentUser.kycVerifiedAt), "MMM d, yyyy")}
                </p>
              )}
            </div>

            {/* 2FA Status */}
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">
                Two-Factor Authentication
              </p>
              <div className="flex items-center gap-2">
                {currentUser.securityInfo?.twoFactorEnabled ? (
                  <>
                    <CheckCircle2 className="size-4 text-green-600" />
                    <span className="text-base font-medium text-green-600">
                      Enabled
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="size-4 text-muted-foreground" />
                    <span className="text-base font-medium text-muted-foreground">
                      Not Enabled
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Account Locked Status */}
            {currentUser.securityInfo?.accountLocked && (
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">
                  Account Status
                </p>
                <div className="flex items-center gap-2">
                  <XCircle className="size-4 text-destructive" />
                  <span className="text-base font-medium text-destructive">
                    Locked
                  </span>
                </div>
                {currentUser.securityInfo?.accountLockedAt && (
                  <p className="text-xs text-muted-foreground">
                    Locked on {format(new Date(currentUser.securityInfo.accountLockedAt), "MMM d, yyyy")}
                  </p>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Emergency Contact Card */}
      {currentUser.emergencyContact && (
        <Card>
          <CardHeader>
            <CardTitle>Emergency Contact</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Name</p>
                <p className="text-base">{currentUser.emergencyContact.name}</p>
              </div>

              {currentUser.emergencyContact.relationship && (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">
                    Relationship
                  </p>
                  <p className="text-base">{currentUser.emergencyContact.relationship}</p>
                </div>
              )}

              {currentUser.emergencyContact.phone && (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">
                    Phone Number
                  </p>
                  <p className="text-base">{currentUser.emergencyContact.phone}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Linked Accounts & Wallets Card */}
      <Card>
        <CardFooter className="flex gap-3">
          <Button asChild variant="outline" className="flex-1">
            <Link href="/platform/account/fiat-accounts">
              <CreditCard className="mr-2 size-4" />
              Manage Fiat Accounts
              <ExternalLink className="ml-2 size-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="flex-1">
            <Link href="/platform/account/wallets">
              <Wallet className="mr-2 size-4" />
              Manage Onchain Wallets
              <ExternalLink className="ml-2 size-4" />
            </Link>
          </Button>
        </CardFooter>
      </Card>

    </div>
  );
}
