import { z } from "zod";

// Form validation schema
export const editStaffSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 characters"),
  address: z.string().min(10, "Address must be at least 10 characters"),
  emergencyContact: z.object({
    name: z.string().min(2, "Emergency contact name is required"),
    relationship: z.string().min(2, "Relationship is required"),
    phone: z.string().min(10, "Emergency contact phone is required"),
  }),
  employmentDetails: z.object({
    employeeId: z.string().min(3, "Employee ID is required"),
    hireDate: z.string().min(1, "Hire date is required"),
    salary: z.number().min(1, "Salary is required"),
    contractType: z.string().min(1, "Contract type is required"),
    workLocation: z.string().min(1, "Work location is required"),
  }),
  bio: z.string().optional(),
});

export type EditStaffFormData = z.infer<typeof editStaffSchema>;

export interface StaffEditData {
  staffDetails: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    department: string;
    status: string;
    permissions: string[];
    lastLogin: string;
    createdAt: string;
    updatedAt: string;
    createdBy: string;
    phone: string;
    address: string;
    emergencyContact: {
      name: string;
      relationship: string;
      phone: string;
    };
    employmentDetails: {
      employeeId: string;
      hireDate: string;
      salary: number;
      contractType: string;
      workLocation: string;
    };
    profileImage: string;
    bio: string;
  };
}
