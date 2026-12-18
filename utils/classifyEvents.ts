import { GameEvent } from "@/interfaces/interfaces";

/** Anything with ScrapedDuck-style start and end times. */
export interface Timed {
  start: string | null;
  end: string | null;
}

export type WithStatus<T> = T & { status: "live" | "upcoming" | "completed" };

export interface ClassifiedEvents<T extends Timed = GameEvent> {
  liveEvents: WithStatus<T>[];
  upcomingEvents: WithStatus<T>[];
  completedEvents: WithStatus<T>[];
}

/**
 * Splits events (or anything with `start` and `end`) into live, upcoming
 * and completed at `now`, sets each one's `status`, and sorts each list.
 *
 * Call this in the browser. Most ScrapedDuck times have no UTC offset and
 * mean the player's local time, and `new Date()` reads them in the time
 * zone of whatever runs it. Times ending in `Z` are global instants.
 */
export function classifyEvents<T extends Timed>(events: T[], now: Date): ClassifiedEvents<T> {
  const liveEvents: WithStatus<T>[] = [];
  const upcomingEvents: WithStatus<T>[] = [];
  const completedEvents: WithStatus<T>[] = [];

  for (const event of events) {
    // ScrapedDuck sends null for unknown dates, and new Date(null) is 1970.
    if (!event.start || !event.end) continue;
    const start = new Date(event.start);
    const end = new Date(event.end);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) continue;

    if (now >= start && now <= end) {
      liveEvents.push({ ...event, status: "live" as const });
    } else if (now < start) {
      upcomingEvents.push({ ...event, status: "upcoming" as const });
    } else {
      completedEvents.push({ ...event, status: "completed" as const });
    }
  }

  // Only events with both dates reach the lists above.
  const time = (date: string | null) => new Date(date as string).getTime();
  liveEvents.sort((a, b) => time(a.end) - time(b.end));
  upcomingEvents.sort((a, b) => time(a.start) - time(b.start));
  completedEvents.sort((a, b) => time(b.end) - time(a.end));

  return { liveEvents, upcomingEvents, completedEvents };
}
