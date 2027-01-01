import { CalendarBoard } from "@/features/calendar/calendar-board";
import { PageHeader } from "@/components/shared/route-states";

export function CalendarPage() {
  return (
    <>
      <PageHeader title="Calendar" lead="" size="sm" />
      <CalendarBoard />
    </>
  );
}
