"use client";

import { useMemo } from "react";
import { GameEvent } from "@/interfaces/interfaces";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";
import { dayLabel, eventsByDay } from "@/utils/dashboardWidgets";
import { eventTypeColorMap } from "@/utils/maps";
import EventPopout from "../../EventsGroup/EventPopout";
import { Skeleton } from "../../shadcn/skeleton";

/** Everything starting in the next seven days, one row per day. */
export function ThisWeek({ events }: { events: GameEvent[] }) {
  // Days are in the viewer's time zone, so this renders in the browser.
  const now = useNow();
  const days = useMemo(() => (now ? eventsByDay(events, now) : null), [events, now]);

  if (!days || !now) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-7 w-full" />
        ))}
      </div>
    );
  }

  return (
    <ol className="flex flex-col divide-y">
      {days.map(({ day, events: dayEvents }, i) => (
        <li key={day.toDateString()} className="flex items-start gap-3 py-1.5">
          <p
            className={cn(
              "w-18 shrink-0 pt-1 text-xs",
              i === 0 ? "font-bold text-primary" : "text-muted-foreground",
            )}
          >
            {dayLabel(day, now)}
          </p>
          {dayEvents.length ? (
            <div className="flex min-w-0 flex-1 flex-wrap gap-1">
              {dayEvents.map((event) => (
                <EventPopout key={event.eventID} gameEvent={event}>
                  <span
                    className={cn(
                      eventTypeColorMap[event.eventType] ?? "bg-gray-400",
                      "max-w-full truncate rounded-md px-2 py-1 text-xs font-bold text-black",
                    )}
                  >
                    {event.name}
                  </span>
                </EventPopout>
              ))}
            </div>
          ) : (
            <p className="pt-1 text-xs text-muted-foreground">Nothing new</p>
          )}
        </li>
      ))}
    </ol>
  );
}
