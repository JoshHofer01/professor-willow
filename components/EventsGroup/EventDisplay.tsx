"use client";

import React from "react";
import { GameEvent } from "@/interfaces/interfaces";
import { useClassifiedEvents } from "@/hooks/use-classified-events";
import { EventPageCard } from "../CustomCards/EventCards";
import BackToTopButton from "../ClientComponents/BackToTopButton";
import EventPopout from "./EventPopout";
import PageContainer from "../PageContainer";
import { Skeleton } from "../shadcn/skeleton";
import { EmptyState } from "../EmptyState";

export type EventStatus = "live" | "upcoming" | "completed";

const pageTitles: Record<EventStatus, string> = {
  live: "Live",
  upcoming: "Upcoming",
  completed: "Completed",
};

const pageDescriptions: Record<EventStatus, string> = {
  live: "Events happening right now. Tap one for its details.",
  upcoming: "Events coming up, soonest first. Tap one to add it to your calendar.",
  completed: "Events that have finished, most recent first.",
};

const EventDisplay = ({
  events,
  status,
}: {
  events: GameEvent[];
  status: EventStatus;
}) => {
  const classified = useClassifiedEvents(events);
  const pageType = pageTitles[status];
  const shown = classified?.[`${status}Events`];

  return (
    <PageContainer title={`${pageType} Events`} description={pageDescriptions[status]}>
      <BackToTopButton />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
        {!shown ? (
          Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-56 w-full" />
          ))
        ) : shown.length > 0 ? (
          shown.map((gameEvent) => (
            <EventPopout key={gameEvent.eventID} gameEvent={gameEvent}>
              <EventPageCard event={gameEvent} />
            </EventPopout>
          ))
        ) : (
          <EmptyState className="col-span-full">No {pageType.toLowerCase()} events right now</EmptyState>
        )}
      </div>
    </PageContainer>
  );
};

export default EventDisplay;
