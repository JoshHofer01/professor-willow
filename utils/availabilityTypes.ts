// Types only: client components import these, so this file must never
// import the Pokédex or evolution indexes (or anything that does).

/** A feed the "Where to get it" list reads. */
export type FeedName = "raids" | "maxBattles" | "eggs" | "research" | "rocket" | "events";

/** A way to get a Pokémon right now, from a feed with no end time. */
export interface CurrentEntry {
  source: Exclude<FeedName, "events">;
  /** The variant as the feed names it, e.g. "Shadow Dialga", "Alolan Grimer". */
  label: string;
  /** e.g. "Tier 5 raid", "1 km egg", a research task. */
  detail: string;
  canBeShiny: boolean;
  /** The site's page for that feed, e.g. /eggs. */
  href: string;
  image: string | null;
}

/** A Pokémon in one section of an event, e.g. its wild spawns. */
export interface EventEntry {
  /** e.g. "Wild spawns", "Raids". */
  section: string;
  label: string;
  canBeShiny: boolean;
  image: string | null;
}

/** An event the Pokémon appears in, with ScrapedDuck's times (worked out in the browser). */
export interface EventAvailabilityData {
  eventID: string;
  name: string;
  start: string;
  end: string;
  entries: EventEntry[];
}

export interface Availability {
  current: CurrentEntry[];
  events: EventAvailabilityData[];
  /** Feeds that were down, so their absence from the list means nothing. */
  unavailable: FeedName[];
}

/** Where to get a pre-evolution, for the "Earlier in its family" box. */
export interface AncestorAvailability {
  id: string;
  name: string;
  dexNr: number;
  current: CurrentEntry[];
  events: EventAvailabilityData[];
}
