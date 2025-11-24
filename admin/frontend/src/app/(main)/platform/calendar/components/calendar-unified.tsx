"use client";

import { useState } from "react";

import { format, addMonths, subMonths } from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Search,
  Grid3X3,
  List,
  ChevronDown,
  Menu,
  Plus,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import calendarsData from "../data/calendars.json";
import eventsData from "../data/events.json";
import { type CalendarEvent } from "../types";

import { CalendarGrid } from "./calendar-grid";
import { EventDialog } from "./event-dialog";

// Define proper types for JSON data
interface EventAuditTrail {
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
}

interface EventData {
  id: string;
  title: string;
  date: string;
  time: string;
  duration: string;
  type: string;
  attendees: string[];
  location: string;
  color: string;
  description?: string;
  priority?: string;
  status?: string;
  department?: string;
  complianceRequired?: boolean;
  auditTrail?: EventAuditTrail;
}

// Import data

interface CalendarMainProps {
  eventDates?: Array<{ date: Date; count: number }>;
}

export function CalendarMain({ eventDates = [] }: CalendarMainProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<"month" | "week" | "day" | "list">(
    "month",
  );
  const [showEventDialog, setShowEventDialog] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(
    null,
  );
  const [showCalendarSheet, setShowCalendarSheet] = useState(false);

  // Convert JSON events to CalendarEvent objects with proper Date objects
  const sampleEvents: CalendarEvent[] = (eventsData as EventData[]).map(
    (event) => ({
      ...event,
      date: new Date(event.date),
      type: event.type as CalendarEvent["type"],
      priority: event.priority as CalendarEvent["priority"],
      status: event.status as CalendarEvent["status"],
      department: event.department as CalendarEvent["department"],
      complianceRequired: event.complianceRequired ?? false,
      auditTrail: {
        createdBy: event.auditTrail?.createdBy ?? "system",
        createdAt: event.auditTrail?.createdAt
          ? new Date(event.auditTrail.createdAt)
          : new Date(),
        updatedBy: event.auditTrail?.updatedBy,
        updatedAt: event.auditTrail?.updatedAt
          ? new Date(event.auditTrail.updatedAt)
          : undefined,
      },
    }),
  );

  const navigateMonth = (direction: "prev" | "next") => {
    setCurrentDate(
      direction === "prev"
        ? subMonths(currentDate, 1)
        : addMonths(currentDate, 1),
    );
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const handleEventClick = (event: CalendarEvent) => {
    setSelectedEvent(event);
    setShowEventDialog(true);
  };

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
  };

  const handleNewCalendar = () => {
    console.log("Creating new calendar");
    // In a real app, this would open a new calendar form
  };

  const handleNewEvent = () => {
    console.log("Creating new event");
    // In a real app, this would open event form
  };

  const renderSidebar = () => (
    <div className="w-full h-full bg-background border-r">
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Calendar</h2>
          <Button size="sm" onClick={handleNewEvent}>
            <Plus className="h-4 w-4 mr-1" />
            Event
          </Button>
        </div>

        {/* Date Picker */}
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(date) => date && handleDateSelect(date)}
          className="rounded-md border"
          modifiers={{
            eventDay: eventDates.map((ed) => ed.date),
          }}
          modifiersStyles={{
            eventDay: { fontWeight: "bold" },
          }}
        />
      </div>

      {/* Mini Calendars List */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium">My Calendars</h3>
          <Button variant="ghost" size="sm" onClick={handleNewCalendar}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-2">
          {calendarsData.map((calendar) => (
            <div key={calendar.id} className="flex items-center space-x-2">
              <div className={cn("w-3 h-3 rounded-full", calendar.color)} />
              <span className="text-sm">{calendar.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="border rounded-lg bg-background relative">
      <div className="flex min-h-[800px]">
        {/* Desktop Sidebar */}
        <div className="hidden xl:block w-80 flex-shrink-0">
          {renderSidebar()}
        </div>

        {/* Main Calendar Panel */}
        <div className="flex-1 min-w-0">
          {/* Calendar Toolbar */}
          <div className="border-b bg-background px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                {/* Mobile Menu Button */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="xl:hidden"
                  onClick={() => setShowCalendarSheet(true)}
                >
                  <Menu className="h-4 w-4" />
                </Button>

                {/* Month Navigation */}
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigateMonth("prev")}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <h2 className="text-lg font-semibold min-w-[140px] text-center">
                    {format(currentDate, "MMMM yyyy")}
                  </h2>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigateMonth("next")}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>

                <Button variant="outline" size="sm" onClick={goToToday}>
                  Today
                </Button>
              </div>

              <div className="flex items-center space-x-2">
                <div className="hidden sm:flex items-center space-x-2">
                  <Button variant="ghost" size="sm" className="text-xs">
                    <Search className="h-4 w-4 mr-1" />
                    Search
                  </Button>
                </div>

                {/* View Mode Toggle */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Grid3X3 className="h-4 w-4 mr-1" />
                      {viewMode === "month"
                        ? "Month"
                        : viewMode === "week"
                          ? "Week"
                          : viewMode === "day"
                            ? "Day"
                            : "List"}
                      <ChevronDown className="h-4 w-4 ml-1" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setViewMode("month")}>
                      <Grid3X3 className="h-4 w-4 mr-2" />
                      Month
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setViewMode("week")}>
                      <List className="h-4 w-4 mr-2" />
                      Week
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setViewMode("day")}>
                      <CalendarIcon className="h-4 w-4 mr-2" />
                      Day
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setViewMode("list")}>
                      <List className="h-4 w-4 mr-2" />
                      List
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>

          {/* Calendar Content */}
          <CalendarGrid
            currentDate={currentDate}
            selectedDate={selectedDate}
            events={sampleEvents}
            onDateSelect={handleDateSelect}
            onEventClick={handleEventClick}
          />
        </div>
      </div>

      {/* Mobile/Tablet Sheet */}
      <Sheet open={showCalendarSheet} onOpenChange={setShowCalendarSheet}>
        <SheetContent side="left" className="w-80 p-0">
          <SheetHeader className="p-4 pb-2">
            <SheetTitle>Calendar</SheetTitle>
            <SheetDescription>
              Browse dates and manage your calendar events
            </SheetDescription>
          </SheetHeader>
          {renderSidebar()}
        </SheetContent>
      </Sheet>

      {/* Event Details Dialog */}
      <EventDialog
        event={selectedEvent}
        open={showEventDialog}
        onOpenChange={setShowEventDialog}
      />
    </div>
  );
}
