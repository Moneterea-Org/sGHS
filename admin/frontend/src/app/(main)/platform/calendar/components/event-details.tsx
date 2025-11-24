"use client";

import { MapPin, Users } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

interface EventDetailsProps {
  formData: EventFormData;
  setFormData: React.Dispatch<React.SetStateAction<EventFormData>>;
  newAttendee: string;
  setNewAttendee: (attendee: string) => void;
  addAttendee: () => void;
  removeAttendee: (attendee: string) => void;
}

export function EventDetails({
  formData,
  setFormData,
  newAttendee,
  setNewAttendee,
  addAttendee,
  removeAttendee,
}: EventDetailsProps) {
  return (
    <>
      {/* Location */}
      <div className="space-y-2">
        <Label htmlFor="location" className="flex items-center gap-2">
          <MapPin className="w-4 h-4" />
          Location
        </Label>
        <Input
          id="location"
          placeholder="Add location..."
          value={formData.location}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, location: e.target.value }))
          }
        />
      </div>

      {/* Attendees */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2">
          <Users className="w-4 h-4" />
          Attendees
        </Label>
        <div className="flex gap-2">
          <Input
            placeholder="Add attendee..."
            value={newAttendee}
            onChange={(e) => setNewAttendee(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && addAttendee()}
          />
          <Button
            onClick={addAttendee}
            variant="outline"
            className="cursor-pointer"
          >
            Add
          </Button>
        </div>
        {formData.attendees.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {formData.attendees.map((attendee) => (
              <Badge
                key={attendee}
                variant="secondary"
                className="flex items-center gap-2 px-2 py-1"
              >
                <Avatar className="w-5 h-5">
                  <AvatarFallback className="text-[10px] font-medium">
                    {attendee
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm">{attendee}</span>
                <button
                  onClick={() => removeAttendee(attendee)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                  type="button"
                >
                  ×
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          placeholder="Add description..."
          value={formData.description}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, description: e.target.value }))
          }
          rows={3}
        />
      </div>
    </>
  );
}
