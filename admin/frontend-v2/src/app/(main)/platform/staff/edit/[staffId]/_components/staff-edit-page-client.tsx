"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ArrowLeft, Camera, FileText, Save, Upload } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useStaffDetails, useStaffDocuments } from "@/hooks/use-staff-details";
import { useUpdateStaff, useUpdateStaffProfileImage, useUploadStaffDocument } from "@/hooks/use-staff-edit";
import type { StaffDocument, UpdateStaffRequest, UploadStaffDocumentRequest } from "@/lib/api/staff";
import { cn, getInitials } from "@/lib/utils";

const documentTypes = [
  { value: "PASSPORT", label: "Passport" },
  { value: "DRIVERS_LICENSE", label: "Drivers License" },
  { value: "NATIONAL_ID", label: "National ID" },
  { value: "RESIDENCE_PERMIT", label: "Residence Permit" },
];

const documentStatuses = [
  { value: "PENDING", label: "Pending" },
  { value: "ACTIVE", label: "Active" },
  { value: "VERIFIED", label: "Verified" },
  { value: "COMPLETED", label: "Completed" },
  { value: "EXPIRED", label: "Expired" },
];

const statusBadgeStyles: Record<string, string> = {
  active: "bg-emerald-500/10 text-emerald-600 border-emerald-500/40",
  verified: "bg-sky-500/10 text-sky-600 border-sky-500/40",
  completed: "bg-violet-500/10 text-violet-600 border-violet-500/40",
  expired: "bg-rose-500/10 text-rose-600 border-rose-500/40",
  pending: "bg-amber-500/10 text-amber-600 border-amber-500/40",
};

type StaffFormState = {
  firstName: string;
  lastName: string;
  middleName: string;
  email: string;
  phone: string;
  address: string;
  bio: string;
  emergencyContactName: string;
  emergencyContactRelationship: string;
  emergencyContactPhone: string;
  employeeId: string;
  hireDate: string;
  salary: string;
  contractType: string;
  workLocation: string;
};

const emptyForm: StaffFormState = {
  firstName: "",
  lastName: "",
  middleName: "",
  email: "",
  phone: "",
  address: "",
  bio: "",
  emergencyContactName: "",
  emergencyContactRelationship: "",
  emergencyContactPhone: "",
  employeeId: "",
  hireDate: "",
  salary: "",
  contractType: "",
  workLocation: "",
};

const formatDate = (value?: string | null) => {
  if (!value) return "N/A";
  try {
    return format(new Date(value), "MMM d, yyyy");
  } catch {
    return "N/A";
  }
};

const normalize = (value: string) => value.trim() || undefined;

const mapUpdatePayload = (form: StaffFormState): UpdateStaffRequest => ({
  firstName: normalize(form.firstName),
  lastName: normalize(form.lastName),
  middleName: normalize(form.middleName),
  phone: normalize(form.phone),
  address: normalize(form.address),
  emergencyContactName: normalize(form.emergencyContactName),
  emergencyContactRelationship: normalize(form.emergencyContactRelationship),
  emergencyContactPhone: normalize(form.emergencyContactPhone),
  employeeId: normalize(form.employeeId),
  hireDate: normalize(form.hireDate),
  salary: form.salary ? Number(form.salary) : undefined,
  contractType: normalize(form.contractType),
  workLocation: normalize(form.workLocation),
  bio: normalize(form.bio),
});

function StaffDocumentsList({ documents }: { documents: StaffDocument[] }) {
  if (documents.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        No documents uploaded yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {documents.map((doc) => {
        const status = doc.status?.toLowerCase() ?? "pending";
        return (
          <div key={doc.id} className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <FileText className="size-8 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">{doc.name}</p>
                <p className="text-xs text-muted-foreground">
                  {doc.fileType ?? "Document"} • {doc.fileSize ?? "N/A"} • Uploaded {formatDate(doc.uploadDate)}
                </p>
                {doc.expiryDate && (
                  <p className="text-xs text-muted-foreground">
                    Expires {formatDate(doc.expiryDate)}
                  </p>
                )}
              </div>
            </div>
            <Badge variant="outline" className={cn("px-2 py-0.5 text-xs capitalize", statusBadgeStyles[status])}>
              {status}
            </Badge>
          </div>
        );
      })}
    </div>
  );
}

export function StaffEditPageClient({ staffId }: { staffId: string }) {
  const { data: staff, isLoading, error } = useStaffDetails(staffId);
  const { data: documents = [], isLoading: docsLoading } = useStaffDocuments(staffId);
  const updateStaff = useUpdateStaff(staffId);
  const updateProfileImage = useUpdateStaffProfileImage(staffId);
  const uploadDocument = useUploadStaffDocument(staffId);

  const [form, setForm] = useState<StaffFormState>(emptyForm);
  const [docName, setDocName] = useState("");
  const [docType, setDocType] = useState(documentTypes[0].value);
  const [docStatus, setDocStatus] = useState(documentStatuses[0].value);
  const [docExpiryDate, setDocExpiryDate] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!staff) return;
    setForm({
      firstName: staff.firstName ?? "",
      lastName: staff.lastName ?? "",
      middleName: staff.middleName ?? "",
      email: staff.email ?? "",
      phone: staff.phone ?? "",
      address: staff.address ?? "",
      bio: staff.bio ?? "",
      emergencyContactName: staff.emergencyContact?.name ?? "",
      emergencyContactRelationship: staff.emergencyContact?.relationship ?? "",
      emergencyContactPhone: staff.emergencyContact?.phone ?? "",
      employeeId: staff.employmentDetails.employeeId ?? "",
      hireDate: staff.employmentDetails.hireDate
        ? staff.employmentDetails.hireDate.slice(0, 10)
        : "",
      salary:
        staff.employmentDetails.salary !== undefined
          ? String(staff.employmentDetails.salary)
          : "",
      contractType: staff.employmentDetails.contractType ?? "",
      workLocation: staff.employmentDetails.workLocation ?? "",
    });
  }, [staff]);

  const fullName = [staff?.firstName, staff?.middleName, staff?.lastName].filter(Boolean).join(" ").trim();
  const initials = getInitials(fullName);
  const hasError = !!error && !staff;

  const handleChange =
    (field: keyof StaffFormState) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setForm((prev) => ({ ...prev, [field]: value }));
    };

  const handleSave = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateStaff.mutate(mapUpdatePayload(form));
  };

  const handleProfileImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Invalid file type", {
        description: "Please select an image file.",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large", {
        description: "Please select an image under 5MB.",
      });
      return;
    }

    updateProfileImage.mutate(file, {
      onSettled: () => {
        if (imageInputRef.current) {
          imageInputRef.current.value = "";
        }
      },
    });
  };

  const handleDocumentUpload = () => {
    if (!docFile) {
      toast.error("Document required", {
        description: "Select a document to upload.",
      });
      return;
    }

    const payload: UploadStaffDocumentRequest = {
      file: docFile,
      name: docName.trim() || undefined,
      type: docType,
      status: docStatus,
      expiryDate: docExpiryDate || undefined,
    };

    uploadDocument.mutate(payload, {
      onSuccess: () => {
        setDocName("");
        setDocExpiryDate("");
        setDocFile(null);
        if (docInputRef.current) {
          docInputRef.current.value = "";
        }
      },
    });
  };

  const documentUploadDisabled =
    uploadDocument.isPending || !docFile || !docType || !docStatus;

  if (isLoading && !staff) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <Skeleton className="h-12 w-60" />
        <Skeleton className="h-56" />
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <Card>
          <CardContent className="py-6 text-center text-sm text-muted-foreground">
            Failed to load staff profile.
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!staff) {
    return null;
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Edit Staff Profile</h1>
          <p className="text-muted-foreground">
            Update staff information, profile image, and documents.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href={`/platform/staff/details/${staffId}`}>
            <ArrowLeft />
            Back to Details
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile Image</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="size-16">
              <AvatarImage src={staff.profileImage ?? undefined} alt={fullName} />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium">{fullName}</p>
              <p className="text-xs text-muted-foreground">{staff.email}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleProfileImageChange}
            />
            <Button
              variant="outline"
              onClick={() => imageInputRef.current?.click()}
              disabled={updateProfileImage.isPending}
            >
              <Camera />
              {updateProfileImage.isPending ? "Uploading..." : "Upload Image"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name</Label>
              <Input id="firstName" value={form.firstName} onChange={handleChange("firstName")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name</Label>
              <Input id="lastName" value={form.lastName} onChange={handleChange("lastName")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="middleName">Middle Name</Label>
              <Input id="middleName" value={form.middleName} onChange={handleChange("middleName")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={form.email} disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" value={form.phone} onChange={handleChange("phone")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" value={form.address} onChange={handleChange("address")} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea id="bio" value={form.bio} onChange={handleChange("bio")} rows={3} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Employment Details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="employeeId">Employee ID</Label>
              <Input id="employeeId" value={form.employeeId} onChange={handleChange("employeeId")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hireDate">Hire Date</Label>
              <Input id="hireDate" type="date" value={form.hireDate} onChange={handleChange("hireDate")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="salary">Salary</Label>
              <Input id="salary" type="number" value={form.salary} onChange={handleChange("salary")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contractType">Contract Type</Label>
              <Input id="contractType" value={form.contractType} onChange={handleChange("contractType")} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="workLocation">Work Location</Label>
              <Input id="workLocation" value={form.workLocation} onChange={handleChange("workLocation")} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Emergency Contact</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="emergencyContactName">Name</Label>
              <Input
                id="emergencyContactName"
                value={form.emergencyContactName}
                onChange={handleChange("emergencyContactName")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="emergencyContactRelationship">Relationship</Label>
              <Input
                id="emergencyContactRelationship"
                value={form.emergencyContactRelationship}
                onChange={handleChange("emergencyContactRelationship")}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="emergencyContactPhone">Phone</Label>
              <Input
                id="emergencyContactPhone"
                value={form.emergencyContactPhone}
                onChange={handleChange("emergencyContactPhone")}
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={updateStaff.isPending}>
            <Save />
            {updateStaff.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>

      <Card>
        <CardHeader>
          <CardTitle>Documents</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col gap-4 md:flex-row">
            <div className="space-y-2 md:flex-[2] md:min-w-0">
              <Label htmlFor="doc-name">Document Name</Label>
              <Input id="doc-name" value={docName} onChange={(event) => setDocName(event.target.value)} className="w-full" />
            </div>
            <div className="space-y-2 md:flex-1 md:min-w-0">
              <Label htmlFor="doc-expiry">Expiry Date</Label>
              <Input
                id="doc-expiry"
                type="date"
                value={docExpiryDate}
                onChange={(event) => setDocExpiryDate(event.target.value)}
                className="w-full"
              />
            </div>
            <div className="space-y-2 md:flex-1 md:min-w-0">
              <Label>Document Type</Label>
              <Select value={docType} onValueChange={setDocType}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {documentTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 md:flex-1 md:min-w-0">
              <Label>Status</Label>
              <Select value={docStatus} onValueChange={setDocStatus}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {documentStatuses.map((status) => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 md:flex-1 md:min-w-0">
              <Label>Document File</Label>
              <div className="flex flex-col gap-2">
                <input
                  ref={docInputRef}
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(event) => setDocFile(event.target.files?.[0] ?? null)}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => docInputRef.current?.click()}
                  className="w-full"
                >
                  <Upload />
                  Select File
                </Button>
                {docFile && (
                  <span className="text-xs text-muted-foreground truncate">
                    {docFile.name}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="button" onClick={handleDocumentUpload} disabled={documentUploadDisabled}>
              <Upload />
              {uploadDocument.isPending ? "Uploading..." : "Upload Document"}
            </Button>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Existing Documents</p>
              {docsLoading && (
                <span className="text-xs text-muted-foreground">Refreshing...</span>
              )}
            </div>
            <StaffDocumentsList documents={documents} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
