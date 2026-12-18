import { GameEvent } from "@/interfaces/interfaces";
import { fetchJson } from "./fetchJson";

/**
 * All events from ScrapedDuck, unclassified, or `null` during an outage.
 *
 * Use this where an outage must not look like "no events", such as an
 * event page, which should fail rather than 404. Live/upcoming/completed
 * depends on the viewer's clock and time zone, so it's worked out in the
 * browser with `classifyEvents`, not here.
 */
export async function fetchEvents(): Promise<GameEvent[] | null> {
  const events = await fetchJson<GameEvent[]>(
    "https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/events.json",
    { source: "getEvents", revalidate: 180 },
  );
  if (!Array.isArray(events)) return null;

  return events.map((event) => ({
    ...event,
    eventType: event.eventType.split(" ")[0],
  }));
}

/** All events from ScrapedDuck. Resolves to `[]` during an outage so pages render their empty states. */
export async function getEvents(): Promise<GameEvent[]> {
  return (await fetchEvents()) ?? [];
}

/**
 * The event with this id, or `null` if the feed doesn't have it. Throws
 * when the feed is down, so an outage never looks like a missing event:
 * Next.js keeps serving the last good page or image instead.
 */
export async function findEvent(eventId: string): Promise<GameEvent | null> {
  const events = await fetchEvents();
  if (!events) throw new Error("Events feed unavailable");
  return events.find((event) => event.eventID === eventId) ?? null;
}
