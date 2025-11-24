import calendarsData from "./data/calendars.json";
import eventDatesData from "./data/event-dates.json";
import eventsData from "./data/events.json";
import {
  type CalendarEvent,
  type Calendar,
  type ComplianceEvent,
  type AuditEvent,
} from "./types";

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

// Import JSON data

// Convert JSON events to CalendarEvent objects with proper Date objects
// Always use current month and year, but preserve day and time from JSON
export const events: CalendarEvent[] = (eventsData as EventData[]).map(
  (event) => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth(); // 0-based month

    // Parse the day from the date string (format: "11T09:00:00.000Z")
    const dayAndTime = event.date.split("T");
    const day = parseInt(dayAndTime[0]);
    const timeStr = dayAndTime[1]; // "09:00:00.000Z"

    // Parse hours and minutes from time string
    const timeParts = timeStr.split(":");
    const hours = parseInt(timeParts[0]);
    const minutes = parseInt(timeParts[1]);

    // Create date with current year/month but original day and time
    const eventDate = new Date(currentYear, currentMonth, day, hours, minutes);

    return {
      ...event,
      date: eventDate,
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
    };
  },
);

// Convert event dates for calendar picker - also use current month/year
export const eventDates = eventDatesData.map((item) => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  // Parse day from date string
  const day = parseInt(item.date.split("T")[0]);
  const eventDate = new Date(currentYear, currentMonth, day);

  return {
    date: eventDate,
    count: item.count,
  };
});

// Calendars data
export const calendars: Calendar[] = calendarsData.map((calendar) => ({
  ...calendar,
  type: calendar.type as Calendar["type"],
  department: calendar.department as Calendar["department"],
  createdAt: new Date(calendar.createdAt || new Date().toISOString()),
}));

// Generate compliance events for sGHS platform
export const complianceEvents: ComplianceEvent[] = [
  {
    id: "comp-001",
    title: "Monthly KYC Review - High Risk Clients",
    date: new Date(2024, new Date().getMonth(), 15, 10, 0),
    type: "kyc_review",
    clientId: "client-001",
    staffId: "staff-001",
    status: "pending",
    priority: "high",
    dueDate: new Date(2024, new Date().getMonth(), 20),
    assignedTo: "Kwame Asante",
    description: "Review KYC documentation for high-risk clients",
    complianceScore: 85,
    riskLevel: "high",
  },
  {
    id: "comp-002",
    title: "AML Transaction Monitoring",
    date: new Date(2024, new Date().getMonth(), 18, 14, 0),
    type: "aml_check",
    staffId: "staff-002",
    status: "in_progress",
    priority: "critical",
    dueDate: new Date(2024, new Date().getMonth(), 18),
    assignedTo: "Ama Serwaa",
    description: "Monitor suspicious transaction patterns",
    complianceScore: 92,
    riskLevel: "medium",
  },
];

// Generate audit events for sGHS platform
export const auditEvents: AuditEvent[] = [
  {
    id: "audit-001",
    title: "Quarterly Internal Compliance Audit",
    date: new Date(2024, new Date().getMonth(), 25, 9, 0),
    type: "internal_audit",
    auditor: "Internal Audit Team",
    scope: ["KYC Processes", "AML Procedures", "Transaction Monitoring"],
    status: "planned",
    findings: [],
    recommendations: [],
    nextAuditDate: new Date(2024, new Date().getMonth() + 3, 25),
  },
];

// Export individual collections for convenience
export { eventsData, eventDatesData, calendarsData };
