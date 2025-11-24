"use client";

import {
  format,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  isSameDay,
  startOfMonth,
  endOfMonth,
} from "date-fns";
import { Clock } from "lucide-react";

import { cn } from "@/lib/utils";

import { type CalendarEvent } from "../types";

interface CalendarGridProps {
  currentDate: Date;
  selectedDate: Date | null;
  events: CalendarEvent[];
  onDateSelect: (date: Date) => void;
  onEventClick: (event: CalendarEvent) => void;
}

export function CalendarGrid({
  currentDate,
  selectedDate,
  events,
  onDateSelect,
  onEventClick,
}: CalendarGridProps) {
  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);

  // Extend to show full weeks (including previous/next month days)
  const calendarStart = new Date(monthStart);
  calendarStart.setDate(calendarStart.getDate() - monthStart.getDay());

  const calendarEnd = new Date(monthEnd);
  calendarEnd.setDate(calendarEnd.getDate() + (6 - monthEnd.getDay()));

  const calendarDays = eachDayOfInterval({
    start: calendarStart,
    end: calendarEnd,
  });

  const getEventsForDay = (date: Date) => {
    return events.filter((event) => isSameDay(event.date, date));
  };

  return (
    <div className="flex-1 bg-background">
      {/* Calendar Header */}
      <div className="grid grid-cols-7 border-b">
        {weekDays.map((day) => (
          <div
            key={day}
            className="p-4 text-center font-medium text-sm text-muted-foreground border-r last:border-r-0"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Body */}
      <div className="grid grid-cols-7 flex-1">
        {calendarDays.map((day) => {
          const dayEvents = getEventsForDay(day);
          const isCurrentMonth = isSameMonth(day, currentDate);
          const isDayToday = isToday(day);
          const isSelected = selectedDate && isSameDay(day, selectedDate);

          return (
            <div
              key={day.toISOString()}
              className={cn(
                "min-h-[120px] border-r border-b last:border-r-0 p-2 cursor-pointer transition-colors",
                isCurrentMonth
                  ? "bg-background hover:bg-accent/50"
                  : "bg-muted/30 text-muted-foreground",
                isSelected && "ring-2 ring-primary ring-inset",
                isDayToday && "bg-accent/20",
              )}
              onClick={() => onDateSelect(day)}
            >
              <div className="flex items-center justify-between mb-1">
                <span
                  className={cn(
                    "text-sm font-medium",
                    isDayToday &&
                      "bg-primary text-primary-foreground rounded-md w-6 h-6 flex items-center justify-center text-xs",
                  )}
                >
                  {format(day, "d")}
                </span>
                {dayEvents.length > 2 && (
                  <span className="text-xs text-muted-foreground">
                    +{dayEvents.length - 2}
                  </span>
                )}
              </div>

              <div className="space-y-1">
                {dayEvents.slice(0, 2).map((event) => (
                  <div
                    key={event.id}
                    className={cn(
                      "text-xs p-1 rounded-sm text-white cursor-pointer truncate",
                      event.color,
                    )}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEventClick(event);
                    }}
                  >
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span className="truncate">{event.title}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
