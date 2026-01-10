"use client";

import { useState } from "react";

import Image from "next/image";
import Link from "next/link";

import { ArrowLeft, Shield, Download, Settings, Camera } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useUpdateStaffProfileImage } from "@/hooks/use-staff";
import { AuthStaff } from "@/types/auth";
import { Staff } from "@/types/staff";

import { ManageStaffDialog } from "./manage-staff-dialog";

interface HeaderCardProps {
  staffDetails: Staff;
  uuid: string;
  loginStaff: AuthStaff;
}

export function HeaderCard({
  staffDetails,
  uuid,
  loginStaff,
}: HeaderCardProps) {
  const [image, setImage] = useState<File | null>(null);
  const { mutate: updateProfileImage } = useUpdateStaffProfileImage();

  const handleImageUpload = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e: Event) => {
      const target = e.target as HTMLInputElement;
      const file = target.files && target.files[0];
      if (file) {
        setImage(file);
        updateProfileImage(file);
      }
    };
    input.click();
  };

  const roleColors = {
    admin: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    manager: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    operator:
      "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    analyst:
      "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  };

  const statusColors = {
    active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    inactive: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
    suspended: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    pending_approval:
      "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  };

  const isSuperAdmin = loginStaff.role === "Super Administrator";
  const isOwnProfile = loginStaff.id === staffDetails.id;

  return (
    <div className="space-y-4">
      <div className="flex items-center">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/platform/staff" className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Staff
          </Link>
        </Button>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Staff Details</h1>
          <p className="text-muted-foreground">
            View and manage staff member information, documents, and activity
            logs
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="relative h-24 w-24 rounded-full bg-muted flex items-center justify-center">
                <Image
                  src={
                    image
                      ? URL.createObjectURL(image)
                      : (staffDetails.profileImage ?? "/default-profile.png")
                  }
                  alt={`${staffDetails.firstName} ${staffDetails.lastName} profile picture`}
                  className="h-24 w-24 rounded-full object-cover"
                  width={96}
                  height={96}
                  sizes="96px"
                  priority={true}
                  quality={85}
                  unoptimized={!!image}
                />
                {isOwnProfile && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute bottom-0 right-0 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                    onClick={handleImageUpload}
                  >
                    <Camera className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <div className="space-y-2">
                <div>
                  <CardTitle className="text-2xl">
                    {staffDetails.firstName} {staffDetails.lastName}
                  </CardTitle>
                  <CardDescription className="text-lg">
                    {staffDetails.email}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    className={`${
                      roleColors[
                        (staffDetails.role?.name as keyof typeof roleColors) ||
                          "operator"
                      ]
                    } px-2 py-1`}
                  >
                    <Shield className="h-3 w-3 mr-1" />
                    {staffDetails.role?.name
                      ? staffDetails.role.name.charAt(0).toUpperCase() +
                        staffDetails.role.name.slice(1)
                      : "Operator"}
                  </Badge>
                  <Badge
                    className={`${statusColors[staffDetails.status]} px-2 py-1`}
                  >
                    {staffDetails.status
                      .replace("_", " ")
                      .replace(/\b\w/g, (l) => l.toUpperCase())}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              {isOwnProfile && (
                <Button variant="outline" size="sm" asChild>
                  <Link
                    href={`/platform/staff/edit/${uuid}`}
                    className="flex items-center gap-2"
                  >
                    <Settings className="h-4 w-4" />
                    Edit Profile
                  </Link>
                </Button>
              )}

              {isSuperAdmin && !isOwnProfile && (
                <ManageStaffDialog staffDetails={staffDetails} uuid={uuid} />
              )}

              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Export Data
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
