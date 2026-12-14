"use client";

import { useMemo } from "react";
import { GameEvent } from "@/interfaces/interfaces";
import { useNow } from "@/hooks/use-now";
import { dateFormatter } from "@/utils/dateFormatter";
import { nextSpotlight } from "@/utils/dashboardWidgets";
import { EventDiffToNow } from "../../ClientComponents/EventDiffToNow";
import EventPopout from "../../EventsGroup/EventPopout";
import { PokemonSprite } from "../../PokemonGroup/PokemonSprite";
import { Badge } from "../../shadcn/badge";
import { Skeleton } from "../../shadcn/skeleton";
import { WidgetEmptyState } from "./WidgetEmptyState";

/** The Spotlight Hour on now, or the next one, with its Pokémon and bonus. */
export function SpotlightHour({ events }: { events: GameEvent[] }) {
  const now = useNow();
  const next = useMemo(() => (now ? nextSpotlight(events, now) : undefined), [events, now]);

  if (next === undefined) return <Skeleton className="h-32 w-full" />;
  if (next === null) return <WidgetEmptyState>No Spotlight Hour scheduled</WidgetEmptyState>;

  const { event, live } = next;
  const spotlight = event.extraData!.spotlight!;
  const featured = spotlight.list?.length ? spotlight.list : [spotlight];

  return (
    <EventPopout gameEvent={event}>
      <div className="flex flex-col gap-3 rounded-lg p-1">
        <div className="flex flex-wrap items-center justify-center gap-4">
          {featured.map((pokemon) => (
            <div key={pokemon.name} className="flex flex-col items-center">
              <PokemonSprite
                name={pokemon.name}
                image={pokemon.image}
                canBeShiny={pokemon.canBeShiny}
                className="w-18 h-18"
              />
              <p className="text-sm font-semibold">{pokemon.name}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="outline">{spotlight.bonus}</Badge>
          {live ? (
            <div className="flex items-center gap-2">
              <Badge>Live now</Badge>
              <span className="text-xs text-muted-foreground">ends in</span>
              <EventDiffToNow eventEnd={event.end} />
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{dateFormatter.format(new Date(event.start))}</span>
              <span aria-hidden="true">·</span>
              <span>in</span>
              <EventDiffToNow eventEnd={event.start} />
            </div>
          )}
        </div>
      </div>
    </EventPopout>
  );
}
