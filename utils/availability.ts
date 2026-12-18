// Server-only: works out "Where to get it" from every feed, using the
// Pokédex and evolution indexes. Client components import only
// ./availabilityTypes.
import { GameEvent, LeakDuckEvent, LeakDuckPokemon, RaidPokemon, Research, RocketLineup } from "@/interfaces/interfaces";
import {
  Availability,
  AncestorAvailability,
  CurrentEntry,
  EventAvailabilityData,
  EventEntry,
  FeedName,
} from "./availabilityTypes";
import { AncestorRule, ancestorRules, countsForAncestor } from "./evolutions";
import { EggGroup } from "./getEggs";
import { MaxBattles, maxBattleBosses } from "./getRaids";
import { encounters } from "./getRocketLineups";
import { findLeakDuckEvent } from "./leakDuck";
import { findPokemonById, resolveSpecies } from "./pokedex";

type Raids = { tier5: RaidPokemon[]; mega: RaidPokemon[]; tier3: RaidPokemon[]; tier1: RaidPokemon[] };

/** Every feed "Where to get it" reads; `null` for a feed that's down. */
export interface AvailabilitySources {
  raids: Raids | null;
  maxBattles: MaxBattles | null;
  eggs: EggGroup[] | null;
  research: { research: Research[] } | null;
  rocket: { leaders: RocketLineup[]; grunts: RocketLineup[] } | null;
  /** ScrapedDuck events joined to their leak-duck pages. */
  events: { event: GameEvent; leak: LeakDuckEvent }[] | null;
}

/** Pairs each ScrapedDuck event with its leak-duck page; `null` if either feed is down. */
export function joinEventFeeds(
  events: GameEvent[] | null,
  leakDuck: LeakDuckEvent[] | null,
): AvailabilitySources["events"] {
  if (!events || !leakDuck) return null;
  return events.flatMap((event) => {
    const leak = findLeakDuckEvent(event.link, leakDuck);
    return leak ? [{ event, leak }] : [];
  });
}

/** Event sections that are a way to get a Pokémon. `shiny` only marks shininess; `moves` isn't a way to get one. */
const EVENT_SECTIONS: Record<string, string> = {
  features: "Featured",
  spawns: "Wild spawns",
  raids: "Raids",
  eggs: "Eggs",
  research: "Research",
  "max-battles": "Max Battles",
  shadow: "Shadow (Team GO Rocket)",
};

const RAID_TIERS: { key: keyof Raids; label: string }[] = [
  { key: "tier5", label: "Tier 5" },
  { key: "mega", label: "Mega" },
  { key: "tier3", label: "Tier 3" },
  { key: "tier1", label: "Tier 1" },
];

function pokemonList(event: LeakDuckEvent, section: string): LeakDuckPokemon[] {
  const list = event.details?.[section];
  return Array.isArray(list)
    ? list.filter(
        (item): item is LeakDuckPokemon => typeof item === "object" && item !== null && typeof item.name === "string",
      )
    : [];
}

const plainName = (name: string) => name.replace(/’/g, "'").trim().toLowerCase();

/** What to match: a dex number, and optionally which listings of it count. */
export interface AvailabilityTarget {
  dexNr: number;
  counts?: (feedName: string) => boolean;
}

/**
 * Every way to get a Pokémon right now, from feeds with no end time
 * (`current`) and from events (`events`, live or not: the browser decides).
 * In-person events are left out: most players can't attend.
 */
export function availabilityFor(target: AvailabilityTarget, sources: AvailabilitySources): Availability {
  const counts = target.counts ?? (() => true);
  const isTarget = (name: string, image?: string | null) =>
    resolveSpecies(name, image)?.pokemon.dexNr === target.dexNr && counts(name);
  const isTargetBoss = (id: string, name: string) => findPokemonById(id)?.dexNr === target.dexNr && counts(name);

  const current: CurrentEntry[] = [];
  const add = (entry: CurrentEntry) => {
    const key = (e: CurrentEntry) => `${e.source}|${e.label}|${e.detail}`;
    if (!current.some((existing) => key(existing) === key(entry))) current.push(entry);
  };

  for (const { key, label } of RAID_TIERS) {
    for (const boss of sources.raids?.[key] ?? []) {
      if (!isTargetBoss(boss.id, boss.names.English)) continue;
      add({
        source: "raids",
        label: boss.shadow ? `Shadow ${boss.names.English}` : boss.names.English,
        detail: `${label}${boss.shadow ? " Shadow" : ""} raid`,
        canBeShiny: boss.shiny,
        href: "/raids",
        image: boss.assets?.image ?? null,
      });
    }
  }

  if (sources.maxBattles) {
    for (const boss of maxBattleBosses(sources.maxBattles)) {
      if (!isTargetBoss(boss.id, boss.names.English)) continue;
      add({
        source: "maxBattles",
        label: boss.names.English,
        detail: `Tier ${boss.level} Max Battle`,
        canBeShiny: boss.shiny,
        href: "/battles",
        image: boss.assets?.image ?? null,
      });
    }
  }

  for (const group of sources.eggs ?? []) {
    for (const egg of group.eggs) {
      if (!isTarget(egg.name, egg.image)) continue;
      const notes = [egg.isAdventureSync && "Adventure Sync", egg.isGiftExchange && "from a gift", egg.isRegional && "regional"];
      const suffix = notes.filter(Boolean).join(", ");
      add({
        source: "eggs",
        label: egg.name,
        detail: `${group.eggType} egg${suffix ? ` (${suffix})` : ""}`,
        canBeShiny: egg.canBeShiny,
        href: "/eggs",
        image: egg.image,
      });
    }
  }

  for (const task of sources.research?.research ?? []) {
    for (const reward of task.rewards ?? []) {
      if (!isTarget(reward.name, reward.image)) continue;
      add({ source: "research", label: reward.name, detail: task.text, canBeShiny: reward.canBeShiny, href: "/research", image: reward.image });
    }
  }

  const lineups = sources.rocket ? [...sources.rocket.leaders, ...sources.rocket.grunts] : [];
  for (const lineup of lineups) {
    for (const pokemon of encounters(lineup)) {
      if (!isTarget(pokemon.name, pokemon.image)) continue;
      const grunt = /grunt/i.test(lineup.title);
      add({
        source: "rocket",
        label: `Shadow ${pokemon.name}`,
        detail: `After beating ${grunt ? `a ${lineup.name}` : lineup.name}`,
        canBeShiny: pokemon.canBeShiny,
        href: "/rocket",
        image: pokemon.image,
      });
    }
  }

  const events: EventAvailabilityData[] = [];
  for (const { event, leak } of sources.events ?? []) {
    if (!leak.is_local_time || !event.start || !event.end) continue;
    const shiny = new Set(pokemonList(leak, "shiny").map((p) => plainName(p.name)));
    const entries: EventEntry[] = Object.entries(EVENT_SECTIONS).flatMap(([section, title]) =>
      pokemonList(leak, section)
        .filter((pokemon) => isTarget(pokemon.name, pokemon.asset_url))
        .map((pokemon) => ({
          section: title,
          label: pokemon.name,
          canBeShiny: pokemon.shiny_available === true || shiny.has(plainName(pokemon.name)),
          image: pokemon.asset_url,
        })),
    );
    if (entries.length) events.push({ eventID: event.eventID, name: event.name, start: event.start, end: event.end, entries });
  }

  const feeds: [FeedName, unknown][] = [
    ["raids", sources.raids],
    ["maxBattles", sources.maxBattles],
    ["eggs", sources.eggs],
    ["research", sources.research],
    ["rocket", sources.rocket],
    ["events", sources.events],
  ];
  return { current, events, unavailable: feeds.filter(([, data]) => data === null).map(([name]) => name) };
}

/**
 * Where to get each of a Pokémon's pre-evolutions right now, nearest
 * first, counting only the forms that lead to it (see `ancestorRules`).
 * Ancestors found nowhere are left out.
 */
export function familyAvailability(
  pokemonId: string,
  sources: AvailabilitySources,
  rules: AncestorRule[] = ancestorRules(pokemonId),
): AncestorAvailability[] {
  return rules.flatMap((rule) => {
    const pokemon = findPokemonById(rule.id);
    if (!pokemon) return [];
    const { current, events } = availabilityFor(
      { dexNr: pokemon.dexNr, counts: (name) => countsForAncestor(name, rule) },
      sources,
    );
    if (!current.length && !events.length) return [];
    return [{ id: pokemon.id, name: pokemon.name, dexNr: pokemon.dexNr, current, events }];
  });
}
