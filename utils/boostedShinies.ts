import manualBoosts from "@/data/boostedShinies.json";
import {
  CommunityDayPokemon,
  GameEvent,
  LeakDuckEvent,
  ShiniesProps,
} from "@/interfaces/interfaces";
import { shinyBoostsFromLeakDuck } from "./leakDuck";
import { findPokemonByName } from "./pokedex";
import { shinyFromDex, shinyFromImage } from "./shinyTiles";

/**
 * A hand-maintained boost, for anything the feeds miss. The file ships
 * empty; add an entry only when a boost is announced in an unusual way.
 */
export interface ManualBoost {
  dexNr: number;
  name: string;
  /** ISO date; without an offset it means the player's local time. */
  startDate: string;
  endDate: string;
  eventName?: string;
}

function shinyFromCommunityDay(
  spawn: CommunityDayPokemon,
  shinies: CommunityDayPokemon[],
  event: GameEvent,
): ShiniesProps {
  const pokemon = findPokemonByName(spawn.name);
  if (pokemon) {
    return shinyFromDex(pokemon.dexNr, pokemon.name, event.start, event.end, event.name);
  }

  // Not in the index (e.g. a regional form): use LeekDuck's shiny image.
  const shinyImage = shinies.find((shiny) => shiny.name === spawn.name)?.image ?? spawn.image;
  return shinyFromImage(spawn.name, shinyImage, event.start, event.end, event.name);
}

function fromCommunityDays(events: GameEvent[]) {
  return events.flatMap((event) => {
    const communityDay = event.extraData?.communityday;
    if (event.eventType !== "community-day" || !event.start || !event.end || !communityDay) {
      return [];
    }
    return (communityDay.spawns ?? []).map((spawn) =>
      shinyFromCommunityDay(spawn, communityDay.shinies ?? [], event),
    );
  });
}

/**
 * Pokémon with boosted shiny odds, from three sources:
 * - Community Days in the ScrapedDuck event feed: their featured spawns.
 * - leak-duck: every event whose bonuses boost shiny odds, plus Community
 *   Days ScrapedDuck has no detail for. Skipped when the feed is down.
 * - data/boostedShinies.json, for anything both feeds miss.
 *
 * Returns every window; the client keeps the ones live for the viewer.
 */
export function getBoostedShinies(
  events: GameEvent[],
  {
    leakDuck = null,
    manual = manualBoosts,
  }: { leakDuck?: LeakDuckEvent[] | null; manual?: ManualBoost[] } = {},
): ShiniesProps[] {
  const fromManual = manual.map((boost) =>
    shinyFromDex(boost.dexNr, boost.name, boost.startDate, boost.endDate, boost.eventName),
  );

  // Ids are per Pokémon and window, so the same boost from two sources collapses.
  const all = [...fromCommunityDays(events), ...shinyBoostsFromLeakDuck(leakDuck ?? []), ...fromManual];
  const unique = new Map<string, ShiniesProps>();
  for (const shiny of all) if (!unique.has(shiny.id)) unique.set(shiny.id, shiny);
  return [...unique.values()];
}
