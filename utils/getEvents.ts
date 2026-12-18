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
