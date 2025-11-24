"use client";

import { useState } from "react";

import { Calendar } from "@/components/ui/calendar";

interface DatePickerProps {
  selectedDate?: Date | null;
  onDateSelect?: (date: Date) => void;
  events?: Array<{ date: Date; count: number }>;
}

export function DatePicker({
  selectedDate,
  onDateSelect,
  events = [],
}: DatePickerProps) {
  const [date, setDate] = useState<Date | undefined>(selectedDate ?? undefined);

  const handleDateSelect = (selectedDate: Date | undefined) => {
    if (selectedDate) {
      setDate(selectedDate);
      onDateSelect?.(selectedDate);
    }
  };

  // Create a map of dates with events for styling
  const eventDates = new Map<string, number>();
  events.forEach((event) => {
    const dateKey = event.date.toDateString();
    eventDates.set(dateKey, event.count);
  });

  return (
    <div className="flex justify-center">
      <Calendar
        mode="single"
        selected={date}
        onSelect={handleDateSelect}
        className="w-full [&_[role=gridcell]_button]:cursor-pointer [&_button]:cursor-pointer"
        modifiers={{
          hasEvents: (date) => {
            const eventCount = eventDates.get(date.toDateString());
            return Boolean(eventCount && eventCount > 0);
          },
        }}
        modifiersClassNames={{
          hasEvents:
            "relative after:absolute after:bottom-1 after:right-1 after:w-1.5 after:h-1.5 after:bg-primary after:rounded-full",
        }}
      />
    </div>
  );
}
