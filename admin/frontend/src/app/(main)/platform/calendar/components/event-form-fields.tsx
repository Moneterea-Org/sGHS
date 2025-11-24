"use client";

import { type CalendarEvent } from "../types";

import { EventAttendees } from "./event-attendees";
import { EventBasicInfo } from "./event-basic-info";
import { EventDateTime } from "./event-date-time";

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

interface EventFormFieldsProps {
  formData: EventFormData;
  setFormData: React.Dispatch<React.SetStateAction<EventFormData>>;
  showCalendar: boolean;
  setShowCalendar: (show: boolean) => void;
  newAttendee: string;
  setNewAttendee: (attendee: string) => void;
  addAttendee: () => void;
  removeAttendee: (attendee: string) => void;
}

export function EventFormFields({
  formData,
  setFormData,
  showCalendar,
  setShowCalendar,
  newAttendee,
  setNewAttendee,
  addAttendee,
  removeAttendee,
}: EventFormFieldsProps) {
  return (
    <div className="space-y-6 py-4">
      <EventBasicInfo formData={formData} setFormData={setFormData} />
      <EventDateTime
        formData={formData}
        setFormData={setFormData}
        showCalendar={showCalendar}
        setShowCalendar={setShowCalendar}
      />
      <EventAttendees
        formData={formData}
        setFormData={setFormData}
        newAttendee={newAttendee}
        setNewAttendee={setNewAttendee}
        addAttendee={addAttendee}
        removeAttendee={removeAttendee}
      />
    </div>
  );
}
