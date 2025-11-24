"use client";

import { format } from "date-fns";
import { CalendarIcon, Clock, MapPin, Users } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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

interface EventDialogProps {
  event: CalendarEvent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EventDialog({ event, open, onOpenChange }: EventDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{event?.title ?? "Event Details"}</DialogTitle>
          <DialogDescription>
            View and manage this calendar event
          </DialogDescription>
        </DialogHeader>
        {event && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-muted-foreground" />
              <span>{format(event.date, "EEEE, MMMM d, yyyy")}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span>
                {event.time} ({event.duration})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-muted-foreground" />
              <span>{event.location}</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-muted-foreground" />
              <div className="flex items-center gap-2">
                <span>Attendees:</span>
                <div className="flex -space-x-2">
                  {event.attendees.map((attendee: string) => (
                    <Avatar
                      key={attendee}
                      className="w-6 h-6 border-2 border-background"
                    >
                      <AvatarFallback className="text-xs">
                        {attendee}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant="secondary"
                className={cn("text-white", event.color)}
              >
                {event.type}
              </Badge>
            </div>
            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                className="flex-1 cursor-pointer"
                onClick={() => {
                  onOpenChange(false);
                }}
              >
                Edit
              </Button>
              <Button
                variant="destructive"
                className="flex-1 cursor-pointer"
                onClick={() => {
                  onOpenChange(false);
                }}
              >
                Delete
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
