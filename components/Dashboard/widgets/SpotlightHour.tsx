"use client";

import Image from "next/image";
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
import { EmptyState } from "../../EmptyState";

/** The Spotlight Hour on now, or the next one: who, what bonus, and when. */
export function SpotlightHour({ events }: { events: GameEvent[] }) {
  const now = useNow();
  const next = useMemo(() => (now ? nextSpotlight(events, now) : undefined), [events, now]);

  if (next === undefined) return <Skeleton className="h-24 w-full" />;
  if (next === null) return <EmptyState>No Spotlight Hour scheduled</EmptyState>;

  const { event, live } = next;
  const spotlight = event.extraData!.spotlight!;
  const featured = spotlight.list?.length ? spotlight.list : [spotlight];

  return (
    <EventPopout gameEvent={event}>
      <div className="flex h-full items-center gap-4 rounded-lg p-1">
        <div className="flex shrink-0">
          {featured.map((pokemon) => (
            <PokemonSprite key={pokemon.name} name={pokemon.name} image={pokemon.image} className="w-24 h-24" />
          ))}
        </div>

        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <p className="flex flex-wrap items-center gap-x-1.5 text-lg font-semibold leading-tight">
            {featured.map((pokemon, i) => (
              <span key={pokemon.name} className="inline-flex items-center gap-1">
                {i > 0 && <span className="text-muted-foreground font-normal">&amp;</span>}
                {pokemon.name}
                {pokemon.canBeShiny && (
                  <Image
                    src="/GoldSparkles.png"
                    width={14}
                    height={14}
                    alt="Possible Shiny"
                    title="Possible Shiny"
                    className="object-contain"
                  />
                )}
              </span>
            ))}
          </p>
          <Badge variant="outline">{spotlight.bonus}</Badge>
          {live ? (
            <div className="flex items-center gap-2">
              <Badge>Live now</Badge>
              <span className="text-xs text-muted-foreground">Ends in</span>
              <EventDiffToNow eventEnd={event.end} />
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              <p className="text-xs text-muted-foreground">{dateFormatter.format(new Date(event.start))}</p>
              <div className="flex items-center gap-1">
                <span className="text-xs text-muted-foreground">Starts in</span>
                <EventDiffToNow eventEnd={event.start} />
              </div>
            </div>
          )}
        </div>
      </div>
    </EventPopout>
  );
}
