"use client";

import { useState } from "react";

import { format, addMonths, subMonths } from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  MoreHorizontal,
  Search,
  Grid3X3,
  List,
  ChevronDown,
  Menu,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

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

interface CalendarMainProps {
  selectedDate?: Date | null;
  onDateSelect?: (date: Date) => void;
  onMenuClick?: () => void;
  events?: CalendarEvent[];
  onEventClick?: (event: CalendarEvent) => void;
}

export function CalendarMain({
  selectedDate,
  onDateSelect,
  onMenuClick,
  events,
  onEventClick,
}: CalendarMainProps) {
  // Use provided events or fallback to imported data
  const sampleEvents: CalendarEvent[] =
    events ??
    (eventsData as EventData[]).map((event) => ({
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
    }));

  const [currentDate, setCurrentDate] = useState(selectedDate ?? new Date());
  const [viewMode, setViewMode] = useState<"month" | "week" | "day" | "list">(
    "month",
  );
  const [showEventDialog, setShowEventDialog] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(
    null,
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
    if (onEventClick) {
      onEventClick(event);
    } else {
      setSelectedEvent(event);
      setShowEventDialog(true);
    }
  };

  const renderListView = () => {
    const upcomingEvents = sampleEvents
      .filter((event) => event.date >= new Date())
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    return (
      <div className="flex-1 p-6">
        <div className="space-y-4">
          {upcomingEvents.map((event) => (
            <Card
              key={event.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => handleEventClick(event)}
            >
              <CardContent className="px-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div
                      className={cn("w-3 h-3 rounded-full mt-1.5", event.color)}
                    />
                    <div className="flex-1">
                      <h3 className="font-medium">{event.title}</h3>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        <div className="flex items-center flex-wrap gap-1">
                          <CalendarIcon className="w-4 h-4" />
                          {format(event.date, "MMM d, yyyy")}
                        </div>
                        <div className="flex items-center flex-wrap gap-1">
                          <Clock className="w-4 h-4" />
                          {event.time}
                        </div>
                        <div className="flex items-center flex-wrap gap-1">
                          <MapPin className="w-4 h-4" />
                          {event.location}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-2">
                      {event.attendees.slice(0, 3).map((attendee) => (
                        <Avatar
                          key={attendee}
                          className="border-2 border-background"
                        >
                          <AvatarFallback className="text-xs">
                            {attendee}
                          </AvatarFallback>
                        </Avatar>
                      ))}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="cursor-pointer"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-col flex-wrap gap-4 p-6 border-b md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4 flex-wrap">
          {/* Mobile Menu Button */}
          <Button
            variant="outline"
            size="sm"
            className="xl:hidden cursor-pointer"
            onClick={onMenuClick}
          >
            <Menu className="w-4 h-4" />
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateMonth("prev")}
              className="cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateMonth("next")}
              className="cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={goToToday}
              className="cursor-pointer"
            >
              Today
            </Button>
          </div>

          <h1 className="text-2xl font-semibold">
            {format(currentDate, "MMMM yyyy")}
          </h1>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search events..." className="pl-10 w-64" />
          </div>

          {/* View Mode Toggle */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="cursor-pointer">
                {viewMode === "month" && <Grid3X3 className="w-4 h-4 mr-2" />}
                {viewMode === "list" && <List className="w-4 h-4 mr-2" />}
                {viewMode.charAt(0).toUpperCase() + viewMode.slice(1)}
                <ChevronDown className="w-4 h-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem
                onClick={() => setViewMode("month")}
                className="cursor-pointer"
              >
                <Grid3X3 className="w-4 h-4 mr-2" />
                Month
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setViewMode("list")}
                className="cursor-pointer"
              >
                <List className="w-4 h-4 mr-2" />
                List
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Calendar Content */}
      {viewMode === "month" ? (
        <CalendarGrid
          currentDate={currentDate}
          selectedDate={selectedDate ?? null}
          events={sampleEvents}
          onDateSelect={onDateSelect ?? (() => {})}
          onEventClick={handleEventClick}
        />
      ) : (
        renderListView()
      )}

      {/* Event Detail Dialog */}
      <EventDialog
        event={selectedEvent}
        open={showEventDialog}
        onOpenChange={setShowEventDialog}
      />
    </div>
  );
}
