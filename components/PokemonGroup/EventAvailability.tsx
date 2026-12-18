"use client";

import Link from "next/link";
import { useNow } from "@/hooks/use-now";
// Types only: the availability logic itself needs the Pokédex index, which stays on the server.
import type { EventAvailabilityData } from "@/utils/availabilityTypes";
import { classifyEvents } from "@/utils/classifyEvents";
import { formatCountdown } from "@/utils/countdown";
import { PokemonSprite } from "./PokemonSprite";

/** Upcoming events further off than this aren't worth listing yet. */
export const UPCOMING_WINDOW_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

/**
 * Events a Pokémon is in, live or starting within 30 days, with a
 * countdown. Event times are mostly the player's local time, so this is
 * worked out in the browser and renders nothing until then.
 */
export function EventAvailability({
  events,
  heading = "Events",
  headingLevel = "h3",
}: {
  events: EventAvailabilityData[];
  heading?: string;
  headingLevel?: "h3" | "h4";
}) {
  const now = useNow();
  if (!now || !events.length) return null;

  const { liveEvents, upcomingEvents } = classifyEvents(events, now);
  const soon = upcomingEvents.filter(
    (event) => new Date(event.start).getTime() - now.getTime() <= UPCOMING_WINDOW_DAYS * DAY,
  );
  const shown = [...liveEvents, ...soon];
  if (!shown.length) return null;

  const Heading = headingLevel;
  return (
    <div className="flex flex-col gap-2">
      <Heading className="text-sm font-semibold text-primary">{heading}</Heading>
      <ul className="flex flex-col gap-2">
        {shown.flatMap((event) =>
          event.entries.map((entry, index) => (
            <li
              key={`${event.eventID}|${entry.section}|${entry.label}|${index}`}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-muted/60 p-3"
            >
              {entry.image && <PokemonSprite name="" image={entry.image} className="size-12 shrink-0" />}
              <div className="flex min-w-0 flex-[1_1_14rem] flex-col">
                <span className="font-semibold">
                  {entry.label} · {entry.section}
                </span>
                <span className="text-sm text-muted-foreground">
                  <Link href={`/events/${encodeURIComponent(event.eventID)}`} className="text-primary hover:underline underline-offset-4">
                    {event.name}
                  </Link>
                  {entry.canBeShiny && " · Can be shiny"}
                </span>
              </div>
              <span className="rounded-full border border-primary px-2.5 py-0.5 text-xs font-semibold text-primary">
                {event.status === "live"
                  ? `Live · ends in ${formatCountdown(new Date(event.end).getTime() - now.getTime())}`
                  : `Starts in ${formatCountdown(new Date(event.start).getTime() - now.getTime())}`}
              </span>
            </li>
          )),
        )}
      </ul>
      <p className="text-xs text-muted-foreground">Event times are worked out in your browser, in your time zone.</p>
    </div>
  );
}
