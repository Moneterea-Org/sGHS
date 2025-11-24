"use client";

import { useEffect } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { Save, X } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useAuth } from "@/hooks/use-auth";
import {
  useAdminUpdateStaffProfile,
  useStaffById,
  useUpdateStaffProfile,
} from "@/hooks/use-staff";
import { UpdateStaffDto } from "@/types/staff";

import { BioForm } from "./bio-form";
import { EmergencyContactForm } from "./emergency-contact-form";
import { EmploymentForm } from "./employment-form";
import { PersonalInfoForm } from "./personal-info-form";
import { editStaffSchema, type EditStaffFormData } from "./types";

interface EditFormProps {
  uuid: string;
}

export function EditForm({ uuid }: EditFormProps) {
  const { staff } = useAuth();

  const { data, isLoading, isError, error } = useStaffById(uuid);
  const updateStaffMutation = useUpdateStaffProfile();
  const updateStaffMutationByAdmin = useAdminUpdateStaffProfile(uuid);

  const form = useForm<EditStaffFormData>({
    resolver: zodResolver(editStaffSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      emergencyContact: {
        name: "",
        relationship: "",
        phone: "",
      },
      employmentDetails: {
        employeeId: "",
        hireDate: undefined,
        salary: 0,
        contractType: "",
        workLocation: "",
      },
      bio: "",
    },
  });

  useEffect(() => {
    if (data) {
      form.reset({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone ?? "",
        address: data.address ?? "",
        emergencyContact: {
          name: data.emergencyContact?.name ?? "",
          relationship: data.emergencyContact?.relationship ?? "",
          phone: data.emergencyContact?.phone ?? "",
        },
        employmentDetails: {
          employeeId: data.employmentDetails.employeeId ?? "",
          hireDate: data.employmentDetails.hireDate ?? "",
          salary: data.employmentDetails.salary ?? 0,
          contractType: data.employmentDetails.contractType ?? "",
          workLocation: data.employmentDetails.workLocation ?? "",
        },
        bio: data.bio ?? "",
      });
    }
  }, [data, form]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading staff details...</p>
        </div>
      </div>
    );
  }

  if (!staff || !data) {
    return null;
  }

  const onSubmit = async (values: EditStaffFormData) => {
    const payload: UpdateStaffDto = {
      firstName: values.firstName,
      lastName: values.lastName,
      phone: values.phone,
      address: values.address,
      bio: values.bio,
      emergencyContactPhone: values.emergencyContact.phone,
      emergencyContactName: values.emergencyContact.name,
      emergencyContactRelationship: values.emergencyContact.relationship,
      employeeId: values.employmentDetails.employeeId,
      hireDate: values.employmentDetails.hireDate,
      salary: values.employmentDetails.salary.toString(),
      contractType: values.employmentDetails.contractType,
      workLocation: values.employmentDetails.workLocation,
    };

    if (staff.role === "Super Administrator" && data.id !== staff.id) {
      // Update other staff profile
      updateStaffMutationByAdmin.mutate(payload);
    } else {
      // Update own profile
      updateStaffMutation.mutate(payload);
    }
  };

  if (isError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-destructive mb-2">Failed to load staff details</p>
          <p className="text-sm text-muted-foreground">{error.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <PersonalInfoForm control={form.control} />
          <EmploymentForm control={form.control} />
          <EmergencyContactForm control={form.control} />
          <BioForm control={form.control} />

          <div className="flex justify-end gap-4">
            <Button type="button" variant="outline">
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button type="submit" disabled={updateStaffMutation.isPending}>
              <Save className="h-4 w-4 mr-2" />
              {updateStaffMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
