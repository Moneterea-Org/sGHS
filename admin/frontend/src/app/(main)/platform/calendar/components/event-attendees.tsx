"use client";

import { Users, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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

interface EventAttendeesProps {
  formData: EventFormData;
  setFormData: React.Dispatch<React.SetStateAction<EventFormData>>;
  newAttendee: string;
  setNewAttendee: (attendee: string) => void;
  addAttendee: () => void;
  removeAttendee: (attendee: string) => void;
}

export function EventAttendees({
  formData,
  newAttendee,
  setNewAttendee,
  addAttendee,
  removeAttendee,
}: EventAttendeesProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">Attendees</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            value={newAttendee}
            onChange={(e) => setNewAttendee(e.target.value)}
            placeholder="Add attendee"
            onKeyPress={(e) => e.key === "Enter" && addAttendee()}
          />
          <Button onClick={addAttendee} size="sm">
            Add
          </Button>
        </div>

        {formData.attendees.length > 0 && (
          <div className="space-y-2">
            <Label>Current Attendees</Label>
            <div className="flex flex-wrap gap-2">
              {formData.attendees.map((attendee) => (
                <div
                  key={attendee}
                  className="flex items-center gap-1 bg-secondary px-2 py-1 rounded-md text-sm"
                >
                  <Users className="w-3 h-3" />
                  <span>{attendee}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                    onClick={() => removeAttendee(attendee)}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
