"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import { type CalendarEvent } from "../types";

interface EventFormData {
  title: string;
  date: Date;
  time: string;
  duration: string;
  type: CalendarEvent["type"];
  location: string;
  description: string;
  attendees: string[];
  priority: CalendarEvent["priority"];
  department: CalendarEvent["department"];
  complianceRequired: boolean;
  allDay: boolean;
  reminder: boolean;
}

interface EventBasicInfoProps {
  formData: EventFormData;
  setFormData: React.Dispatch<React.SetStateAction<EventFormData>>;
}

const eventTypes = [
  {
    value: "compliance_review",
    label: "Compliance Review",
    color: "bg-blue-500",
  },
  { value: "audit_check", label: "Audit Check", color: "bg-purple-500" },
  { value: "staff_meeting", label: "Staff Meeting", color: "bg-green-500" },
  {
    value: "client_onboarding",
    label: "Client Onboarding",
    color: "bg-orange-500",
  },
  { value: "kyc_verification", label: "KYC Verification", color: "bg-red-500" },
  { value: "aml_monitoring", label: "AML Monitoring", color: "bg-yellow-500" },
  {
    value: "system_maintenance",
    label: "System Maintenance",
    color: "bg-gray-500",
  },
  {
    value: "regulatory_submission",
    label: "Regulatory Submission",
    color: "bg-indigo-500",
  },
  {
    value: "training_session",
    label: "Training Session",
    color: "bg-pink-500",
  },
  {
    value: "incident_response",
    label: "Incident Response",
    color: "bg-red-600",
  },
];

export function EventBasicInfo({ formData, setFormData }: EventBasicInfoProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">Basic Information</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="title">Event Title</Label>
          <Input
            id="title"
            value={formData.title}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, title: e.target.value }))
            }
            placeholder="Enter event title"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="type">Event Type</Label>
            <Select
              value={formData.type}
              onValueChange={(value) =>
                setFormData((prev) => ({
                  ...prev,
                  type: value as CalendarEvent["type"],
                }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {eventTypes.map((type) => (
                  <div key={type.value} className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${type.color}`} />
                    <SelectItem value={type.value}>{type.label}</SelectItem>
                  </div>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="department">Department</Label>
            <Select
              value={formData.department}
              onValueChange={(value) =>
                setFormData((prev) => ({
                  ...prev,
                  department: value as CalendarEvent["department"],
                }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="operations">Operations</SelectItem>
                <SelectItem value="compliance">Compliance</SelectItem>
                <SelectItem value="finance">Finance</SelectItem>
                <SelectItem value="technology">Technology</SelectItem>
                <SelectItem value="customer_support">
                  Customer Support
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="priority">Priority</Label>
            <Select
              value={formData.priority}
              onValueChange={(value) =>
                setFormData((prev) => ({
                  ...prev,
                  priority: value as CalendarEvent["priority"],
                }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              value={formData.location}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  location: e.target.value,
                }))
              }
              placeholder="Enter location"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                description: e.target.value,
              }))
            }
            placeholder="Enter event description"
            rows={3}
          />
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="complianceRequired"
            checked={formData.complianceRequired}
            onCheckedChange={(checked) =>
              setFormData((prev) => ({
                ...prev,
                complianceRequired: checked as boolean,
              }))
            }
          />
          <Label htmlFor="complianceRequired">Compliance Required</Label>
        </div>
      </CardContent>
    </Card>
  );
}
