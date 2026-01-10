"use client";

import React, { useState } from "react";

import { useRouter } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateStaff } from "@/hooks/use-auth";
import { getContentByPath } from "@/lib/content";

const registerSchema = z
  .object({
    token: z.string(),
    firstName: z.string().min(2, getContentByPath("auth.validation.firstNameMinLength")),
    lastName: z.string().min(2, getContentByPath("auth.validation.lastNameMinLength")),
    middleName: z.string().optional(),
    email: z.string().email(getContentByPath("auth.validation.invalidEmail")),
    password: z.string().min(8, getContentByPath("auth.validation.passwordMinLengthRegister")),
    confirmPassword: z.string(),
    role: z.string(),
    phone: z.string().optional(),
    address: z.string().optional(),
    emergencyContactName: z.string().optional(),
    emergencyContactRelationship: z.string().optional(),
    emergencyContactPhone: z.string().optional(),
    employeeId: z.string().optional(),
    bio: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: getContentByPath("auth.validation.passwordsDoNotMatch"),
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

interface RegisterDefaultValues {
  token: string;
  email: string;
  role: string;
  roleId: string;
}

interface RegisterFormProps {
  defaultValues: RegisterDefaultValues;
}

export function RegisterForm({ defaultValues }: RegisterFormProps) {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const createStaffMutation = useCreateStaff();

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      middleName: "",
      password: "",
      confirmPassword: "",
      phone: "",
      address: "",
      bio: "",
      ...defaultValues,
    },
  });

  const onSubmit = async (data: RegisterFormValues) => {
    // Prepare the new staff data for API compatibility
    const newStaffData = {
      token: data.token,
      firstName: data.firstName,
      lastName: data.lastName,
      middleName: data.middleName,
      email: data.email,
      password: data.confirmPassword,
      roleId: defaultValues.roleId,
      phone: data.phone,
      address: data.address,
      emergencyContactName: data.emergencyContactName,
      emergencyContactRelationship: data.emergencyContactRelationship,
      emergencyContactPhone: data.emergencyContactPhone,
      employeeId: data.employeeId,
      bio: data.bio,
    };

    // Submit mutation to create staff member
    createStaffMutation.mutate(
      { ...newStaffData },
      {
        onSuccess: () => {
          form.reset();
          // Navigate to login - use replace to avoid back button issues
          router.replace("/auth/login");
        },
      },
    );
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{getContentByPath("ui.label.firstName")}</FormLabel>
                <FormControl>
                  <Input placeholder={getContentByPath("ui.placeholder.firstName")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="lastName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{getContentByPath("ui.label.lastName")}</FormLabel>
                <FormControl>
                  <Input placeholder={getContentByPath("ui.placeholder.lastName")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="middleName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{getContentByPath("ui.label.middleName")}</FormLabel>
              <FormControl>
                <Input placeholder={getContentByPath("ui.placeholder.middleName")} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{getContentByPath("ui.label.email")}</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  placeholder={getContentByPath("ui.placeholder.email")}
                  disabled
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{getContentByPath("ui.label.role")}</FormLabel>
              <FormControl>
                <Input disabled {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{getContentByPath("ui.label.password")}</FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder={getContentByPath("ui.placeholder.password")}
                    {...field}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{getContentByPath("ui.label.confirmPassword")}</FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder={getContentByPath("ui.placeholder.password")}
                    {...field}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{getContentByPath("ui.label.phone")}</FormLabel>
              <FormControl>
                <Input placeholder={getContentByPath("ui.placeholder.phone")} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{getContentByPath("ui.label.address")}</FormLabel>
              <FormControl>
                <Textarea
                  placeholder={getContentByPath("ui.placeholder.address")}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="bio"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{getContentByPath("ui.label.bio")}</FormLabel>
              <FormControl>
                <Textarea placeholder={getContentByPath("ui.placeholder.bio")} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          className="w-full"
          // disabled={createStaffMutation.isPending}
        >
          {createStaffMutation.isPending && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          {getContentByPath("ui.button.register")}
        </Button>
      </form>
    </Form>
  );
}
