import Link from "next/link";
import { Sparkles } from "lucide-react";
import type { AncestorAvailability, Availability, CurrentEntry, FeedName } from "@/utils/availabilityTypes";
import { pokemonHref } from "@/utils/pokedex";
import { EventAvailability } from "./EventAvailability";
import { PokemonSection } from "./PokemonSection";
import { PokemonSprite } from "./PokemonSprite";

const SOURCE_PAGES: Record<CurrentEntry["source"], string> = {
  raids: "Raids",
  maxBattles: "Max Battles",
  eggs: "Egg pool",
  research: "Research",
  rocket: "Rocket line-ups",
};

const FEED_NAMES: Record<FeedName, string> = {
  raids: "raid",
  maxBattles: "Max Battle",
  eggs: "egg",
  research: "research",
  rocket: "Team GO Rocket",
  events: "event",
};

/** "Raid and event data is unavailable right now, so this list may be incomplete." */
export function unavailableMessage(feeds: FeedName[]): string {
  const list = new Intl.ListFormat("en", { type: "conjunction" }).format(feeds.map((feed) => FEED_NAMES[feed]));
  return `${list.charAt(0).toUpperCase()}${list.slice(1)} data is unavailable right now, so this list may be incomplete.`;
}

function CurrentRow({ entry, labelHref }: { entry: CurrentEntry; labelHref?: string }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {entry.image && <PokemonSprite name="" image={entry.image} className="size-10 shrink-0" />}
      <span className="min-w-0 flex-[1_1_14rem] text-sm">
        <span className="font-semibold">
          {labelHref ? (
            <Link href={labelHref} className="text-primary hover:underline underline-offset-4">
              {entry.label}
            </Link>
          ) : (
            entry.label
          )}
        </span>{" "}
        · {entry.detail}
      </span>
      {entry.canBeShiny && (
        <span className="inline-flex items-center gap-1 text-xs text-yellow-400">
          <Sparkles aria-hidden="true" className="size-3" />
          Can be shiny
        </span>
      )}
      <Link href={entry.href} className="text-sm text-primary hover:underline underline-offset-4">
        {SOURCE_PAGES[entry.source]}
      </Link>
    </li>
  );
}

function FamilyBox({ family }: { family: AncestorAvailability[] }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-dashed border-amber-400 p-4">
      <h3 className="text-sm font-semibold text-amber-400">Earlier in its family</h3>
      {family.map((ancestor) => (
        <div key={ancestor.id} className="flex flex-col gap-3">
          {ancestor.current.length > 0 && (
            <ul className="flex flex-col gap-2" aria-label={`Where to get ${ancestor.name}`}>
              {ancestor.current.map((entry) => (
                <CurrentRow key={`${entry.source}|${entry.label}|${entry.detail}`} entry={entry} labelHref={pokemonHref(ancestor.id)} />
              ))}
            </ul>
          )}
          <EventAvailability events={ancestor.events} heading={`${ancestor.name} in events`} headingLevel="h4" />
        </div>
      ))}
    </div>
  );
}

/**
 * Every way to get a Pokémon right now: events (worked out in the
 * browser), raids, Max Battles, eggs, research and Rocket battles, and its
 * pre-evolutions in the dashed "Earlier in its family" box.
 */
export function AvailabilityPanel({
  availability,
  family,
}: {
  availability: Availability;
  family: AncestorAvailability[];
}) {
  const { current, events, unavailable } = availability;
  const hasEvents = events.length > 0 || family.some((ancestor) => ancestor.events.length > 0);

  return (
    <PokemonSection title="Where to get it right now">
      <EventAvailability events={events} />

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-primary">Raids, Max Battles, eggs, research and Team GO Rocket</h3>
        {current.length > 0 ? (
          <ul className="flex flex-col gap-2" aria-label="Where to get it now">
            {current.map((entry) => (
              <CurrentRow key={`${entry.source}|${entry.label}|${entry.detail}`} entry={entry} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Not in any of these right now. Wild spawns depend on location and weather, so it may still appear in
            the wild.
          </p>
        )}
      </div>

      {unavailable.length > 0 && <p className="text-sm text-amber-400">{unavailableMessage(unavailable)}</p>}

      {family.length > 0 && <FamilyBox family={family} />}

      {hasEvents && (
        <p className="text-xs text-muted-foreground">Event times are worked out in your browser, in your time zone.</p>
      )}
    </PokemonSection>
  );
}
