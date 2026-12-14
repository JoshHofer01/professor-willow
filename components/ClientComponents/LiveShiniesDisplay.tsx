"use client";

import { useMemo } from "react";
import { Spinner } from "../shadcn/spinner";
import { ShiniesProps } from "@/interfaces/interfaces";
import Link from "next/link";
import Image from "next/image";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";

/** Past this many tiles the card asks the dashboard grid for a wider cell. */
export const WIDE_AFTER = 8;

/** Live shinies grouped by the event giving the boost, in first-seen order. */
function groupByEvent(shinies: ShiniesProps[]) {
  const groups = new Map<string, ShiniesProps[]>();
  for (const shiny of shinies) {
    const key = shiny.eventName ?? "";
    groups.set(key, [...(groups.get(key) ?? []), shiny]);
  }
  return [...groups.entries()].map(([eventName, items]) => ({ eventName, items }));
}

export const LiveShiniesDisplay = ({ boostedShinies }: { boostedShinies: ShiniesProps[] }) => {
  // Boost windows are in the viewer's local time, so filter in the browser.
  const now = useNow();
  const liveBoostedShinies = useMemo(
    () =>
      now &&
      boostedShinies.filter(
        (pokemon) => now >= new Date(pokemon.startDate) && now < new Date(pokemon.endDate),
      ),
    [boostedShinies, now],
  );

  if (liveBoostedShinies === null) {
    return (
      <div className="flex justify-center items-center h-18">
        <Spinner />
      </div>
    );
  }

  if (!liveBoostedShinies.length) {
    return (
      <div className="flex items-center justify-center h-18 bg-linear-to-b from-foreground/10 to-card rounded-lg">
        <span className="text-md sm:text-lg px-1 font-semibold">No Boosted Shinies</span>
      </div>
    );
  }

  const wide = liveBoostedShinies.length > WIDE_AFTER;
  const groups = groupByEvent(liveBoostedShinies);
  const showHeadings = groups.length > 1;

  return (
    // data-widget-span lets the dashboard grid give a long list two columns.
    <div data-widget-span={wide ? "wide" : undefined} className="@container">
      <div
        className={cn(
          "grid gap-4",
          wide
            ? "grid-cols-4 @md:grid-cols-6 @xl:grid-cols-8"
            : "grid-cols-4 md:grid-cols-3 lg:grid-cols-4",
        )}
      >
        {groups.map(({ eventName, items }) => (
          <MapShinies
            key={eventName}
            heading={showHeadings ? eventName || "Other boosts" : undefined}
            shinies={items}
          />
        ))}
      </div>
    </div>
  );
};

const ShinyImage = ({ pokemon }: { pokemon: ShiniesProps }) => (
  <Image
    src={pokemon.image}
    alt={pokemon.name}
    width={96}
    height={96}
    className="object-scale-down max-h-20 max-w-20"
  />
);

const MapShinies = ({ shinies, heading }: { shinies: ShiniesProps[]; heading?: string }) => {
  return (
    <>
      {heading && (
        <p className="col-span-full text-xs text-muted-foreground font-semibold truncate">
          {heading}
        </p>
      )}
      {shinies.map((pokemon) => (
        <div key={pokemon.id} className="flex items-center justify-center p-1">
          {pokemon.href ? (
            <Link href={pokemon.href} className="flex items-center justify-center h-full">
              <ShinyImage pokemon={pokemon} />
            </Link>
          ) : (
            <ShinyImage pokemon={pokemon} />
          )}
        </div>
      ))}
    </>
  );
};
