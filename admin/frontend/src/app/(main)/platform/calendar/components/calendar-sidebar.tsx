"use client";

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

import { Calendars } from "./calendars";
import { DatePicker } from "./date-picker";

interface CalendarSidebarProps {
  selectedDate?: Date | null;
  onDateSelect?: (date: Date) => void;
  onNewCalendar?: () => void;
  onNewEvent?: () => void;
  onNewComplianceEvent?: () => void;
  onNewAuditEvent?: () => void;
  events?: Array<{ date: Date; count: number }>;
  className?: string;
}

export function CalendarSidebar({
  selectedDate,
  onDateSelect,
  onNewCalendar,
  onNewEvent,
  onNewComplianceEvent,
  onNewAuditEvent,
  events = [],
  className,
}: CalendarSidebarProps) {
  return (
    <div
      className={`flex flex-col h-full bg-background rounded-lg ${className}`}
    >
      {/* sGHS Platform Actions */}
      <div className="p-6 border-b space-y-2">
        <Button className="w-full cursor-pointer" onClick={onNewEvent}>
          <Plus className="w-4 h-4 mr-2" />
          General Event
        </Button>
        <Button
          variant="outline"
          className="w-full cursor-pointer"
          onClick={onNewComplianceEvent}
        >
          <Plus className="w-4 h-4 mr-2" />
          Compliance Event
        </Button>
        <Button
          variant="outline"
          className="w-full cursor-pointer"
          onClick={onNewAuditEvent}
        >
          <Plus className="w-4 h-4 mr-2" />
          Audit Event
        </Button>
      </div>

      {/* Date Picker */}
      <DatePicker
        selectedDate={selectedDate}
        onDateSelect={onDateSelect}
        events={events}
      />

      <Separator />

      {/* Calendars */}
      <div className="flex-1 p-4">
        <Calendars
          onNewCalendar={onNewCalendar}
          onCalendarToggle={(calendarId, visible) => {
            console.log(`Calendar ${calendarId} visibility: ${visible}`);
          }}
          onCalendarEdit={(calendarId) => {
            console.log(`Edit calendar: ${calendarId}`);
          }}
          onCalendarDelete={(calendarId) => {
            console.log(`Delete calendar: ${calendarId}`);
          }}
        />
      </div>

      {/* Footer */}
      <div className="p-4 border-t">
        <Button
          variant="outline"
          className="w-full justify-start cursor-pointer"
          onClick={onNewCalendar}
        >
          <Plus className="w-4 h-4 mr-2" />
          New Calendar
        </Button>
      </div>
    </div>
  );
}
