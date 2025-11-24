"use client";

import { useState, useCallback, useEffect } from "react";

import {
  type CalendarEvent,
  type ComplianceEvent,
  type AuditEvent,
} from "./types";

export interface UseCalendarState {
  selectedDate: Date | null;
  showEventForm: boolean;
  editingEvent: CalendarEvent | null;
  showCalendarSheet: boolean;
  events: CalendarEvent[];
  complianceEvents: ComplianceEvent[];
  auditEvents: AuditEvent[];
  activeCalendar: string;
  viewMode: "month" | "week" | "day" | "list" | "compliance" | "audit";
}

export interface UseCalendarActions {
  setSelectedDate: (date: Date) => void;
  setShowEventForm: (show: boolean) => void;
  setEditingEvent: (event: CalendarEvent | null) => void;
  setShowCalendarSheet: (show: boolean) => void;
  setActiveCalendar: (calendarId: string) => void;
  setViewMode: (mode: UseCalendarState["viewMode"]) => void;
  handleDateSelect: (date: Date) => void;
  handleNewEvent: () => void;
  handleNewCalendar: () => void;
  handleNewComplianceEvent: () => void;
  handleNewAuditEvent: () => void;
  handleSaveEvent: (eventData: Partial<CalendarEvent>) => void;
  handleDeleteEvent: (eventId: string) => void;
  handleEditEvent: (event: CalendarEvent) => void;
  handleComplianceAction: (
    eventId: string,
    action: "approve" | "reject" | "escalate",
  ) => void;
  handleAuditAction: (
    eventId: string,
    action: "start" | "complete" | "schedule_followup",
  ) => void;
  getEventsByDepartment: (department: string) => CalendarEvent[];
  getComplianceEventsByStatus: (status: string) => ComplianceEvent[];
  getAuditEventsByStatus: (status: string) => AuditEvent[];
}

export interface UseCalendarReturn
  extends UseCalendarState,
    UseCalendarActions {}

export function useCalendar(
  initialEvents: CalendarEvent[] = [],
  initialComplianceEvents: ComplianceEvent[] = [],
  initialAuditEvents: AuditEvent[] = [],
): UseCalendarReturn {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [showCalendarSheet, setShowCalendarSheet] = useState(false);
  const [events] = useState<CalendarEvent[]>(initialEvents);
  const [complianceEvents] = useState<ComplianceEvent[]>(
    initialComplianceEvents,
  );
  const [auditEvents] = useState<AuditEvent[]>(initialAuditEvents);
  const [activeCalendar, setActiveCalendar] = useState<string>("compliance");
  const [viewMode, setViewMode] =
    useState<UseCalendarState["viewMode"]>("month");

  // Set initial date after hydration to avoid SSR mismatch
  useEffect(() => {
    if (!selectedDate) {
      setSelectedDate(new Date());
    }
  }, [selectedDate]);

  const handleDateSelect = useCallback((date: Date) => {
    setSelectedDate(date);
    // Auto-close mobile sheet when date is selected
    setShowCalendarSheet(false);
  }, []);

  const handleNewEvent = useCallback(() => {
    setEditingEvent(null);
    setShowEventForm(true);
  }, []);

  const handleNewCalendar = useCallback(() => {
    console.log("Creating new calendar for sGHS platform");
    // In a real app, this would open a new calendar form with sGHS-specific options
  }, []);

  const handleNewComplianceEvent = useCallback(() => {
    console.log("Creating new compliance event");
    // In a real app, this would open compliance-specific event form
  }, []);

  const handleNewAuditEvent = useCallback(() => {
    console.log("Creating new audit event");
    // In a real app, this would open audit-specific event form
  }, []);

  const handleSaveEvent = useCallback((eventData: Partial<CalendarEvent>) => {
    console.log("Saving sGHS event:", eventData);
    // In a real app, this would save to backend with audit trail
    setShowEventForm(false);
    setEditingEvent(null);
  }, []);

  const handleDeleteEvent = useCallback((eventId: string) => {
    console.log("Deleting event:", eventId);
    // In a real app, this would delete from backend with audit trail
    setShowEventForm(false);
    setEditingEvent(null);
  }, []);

  const handleEditEvent = useCallback((event: CalendarEvent) => {
    setEditingEvent(event);
    setShowEventForm(true);
  }, []);

  const handleComplianceAction = useCallback(
    (eventId: string, action: "approve" | "reject" | "escalate") => {
      console.log(`Compliance action ${action} for event ${eventId}`);
      // In a real app, this would update compliance status and create audit log
    },
    [],
  );

  const handleAuditAction = useCallback(
    (eventId: string, action: "start" | "complete" | "schedule_followup") => {
      console.log(`Audit action ${action} for event ${eventId}`);
      // In a real app, this would update audit status and create audit log
    },
    [],
  );

  const getEventsByDepartment = useCallback(
    (department: string) => {
      return events.filter((event) => event.department === department);
    },
    [events],
  );

  const getComplianceEventsByStatus = useCallback(
    (status: string) => {
      return complianceEvents.filter((event) => event.status === status);
    },
    [complianceEvents],
  );

  const getAuditEventsByStatus = useCallback(
    (status: string) => {
      return auditEvents.filter((event) => event.status === status);
    },
    [auditEvents],
  );

  return {
    // State
    selectedDate,
    showEventForm,
    editingEvent,
    showCalendarSheet,
    events,
    complianceEvents,
    auditEvents,
    activeCalendar,
    viewMode,
    // Actions
    setSelectedDate,
    setShowEventForm,
    setEditingEvent,
    setShowCalendarSheet,
    setActiveCalendar,
    setViewMode,
    handleDateSelect,
    handleNewEvent,
    handleNewCalendar,
    handleNewComplianceEvent,
    handleNewAuditEvent,
    handleSaveEvent,
    handleDeleteEvent,
    handleEditEvent,
    handleComplianceAction,
    handleAuditAction,
    getEventsByDepartment,
    getComplianceEventsByStatus,
    getAuditEventsByStatus,
  };
}
