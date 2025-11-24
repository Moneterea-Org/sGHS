"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import { type CalendarEvent } from "../types";

import { EventFormFields } from "./event-form-fields";

interface EventFormProps {
  event?: CalendarEvent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (event: Partial<CalendarEvent>) => void;
  onDelete?: (eventId: string) => void;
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

const getDefaultFormData = () => ({
  title: "",
  date: new Date(),
  time: "9:00 AM",
  duration: "1 hour",
  type: "compliance_review" as CalendarEvent["type"],
  location: "",
  description: "",
  attendees: [],
  priority: "medium" as CalendarEvent["priority"],
  department: "compliance" as CalendarEvent["department"],
  complianceRequired: false,
  allDay: false,
  reminder: true,
});

const getInitialFormData = (event?: CalendarEvent | null) => {
  if (!event) return getDefaultFormData();

  return {
    title: event.title,
    date: event.date,
    time: event.time,
    duration: event.duration,
    type: event.type,
    location: event.location,
    description: event.description ?? "",
    attendees: event.attendees,
    priority: event.priority,
    department: event.department,
    complianceRequired: event.complianceRequired,
    allDay: false,
    reminder: true,
  };
};

export function EventForm({
  event,
  open,
  onOpenChange,
  onSave,
  onDelete,
}: EventFormProps) {
  const [formData, setFormData] = useState(getInitialFormData(event));

  const [showCalendar, setShowCalendar] = useState(false);
  const [newAttendee, setNewAttendee] = useState("");

  const handleSave = () => {
    const eventData: Partial<CalendarEvent> = {
      ...formData,
      id: event?.id,
      color:
        eventTypes.find((t) => t.value === formData.type)?.color ??
        "bg-blue-500",
    };
    onSave(eventData);
    onOpenChange(false);
  };

  const handleDelete = () => {
    if (event?.id && onDelete) {
      onDelete(event.id);
      onOpenChange(false);
    }
  };

  const addAttendee = () => {
    if (
      newAttendee.trim() &&
      !formData.attendees.includes(newAttendee.trim())
    ) {
      setFormData((prev) => ({
        ...prev,
        attendees: [...prev.attendees, newAttendee.trim()],
      }));
      setNewAttendee("");
    }
  };

  const removeAttendee = (attendee: string) => {
    setFormData((prev) => ({
      ...prev,
      attendees: prev.attendees.filter((a) => a !== attendee),
    }));
  };

  const selectedEventType = eventTypes.find((t) => t.value === formData.type);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div
              className={cn("w-3 h-3 rounded-full", selectedEventType?.color)}
            />
            {event ? "Edit Event" : "Create New Event"}
          </DialogTitle>
          <DialogDescription>
            {event
              ? "Make changes to this event"
              : "Add a new event to your calendar"}
          </DialogDescription>
        </DialogHeader>

        <EventFormFields
          formData={formData}
          setFormData={setFormData}
          showCalendar={showCalendar}
          setShowCalendar={setShowCalendar}
          newAttendee={newAttendee}
          setNewAttendee={setNewAttendee}
          addAttendee={addAttendee}
          removeAttendee={removeAttendee}
        />

        {/* Actions */}
        <div className="flex gap-3 pt-6">
          <Button onClick={handleSave} className="flex-1 cursor-pointer">
            {event ? "Update Event" : "Create Event"}
          </Button>
          {event && onDelete && (
            <Button
              onClick={handleDelete}
              variant="destructive"
              className="cursor-pointer"
            >
              Delete
            </Button>
          )}
          <Button
            onClick={() => onOpenChange(false)}
            variant="outline"
            className="cursor-pointer"
          >
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
