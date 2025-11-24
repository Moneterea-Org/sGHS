import { Calendar } from "./components/calendar";
import { events, eventDates, complianceEvents, auditEvents } from "./data";

export default function CalendarPage() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            sGHS Platform Calendar
          </h1>
          <p className="text-muted-foreground">
            Manage compliance schedules, audit activities, and operational
            events.
          </p>
        </div>
      </div>
      <Calendar
        events={events}
        eventDates={eventDates}
        complianceEvents={complianceEvents}
        auditEvents={auditEvents}
      />
    </div>
  );
}
