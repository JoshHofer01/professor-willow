import { EggPokemon } from "@/interfaces/interfaces";
import { fetchJson } from "./fetchJson";
import { pokedexHrefForName } from "./pokedex";

export const EGGS_URL = "https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/eggs.json";

export interface EggGroup {
  /** e.g. "5 km" */
  eggType: string;
  eggs: EggPokemon[];
}

/** The distance in km, for sorting; unknown labels sort last. */
function distance(eggType: string) {
  const km = parseFloat(eggType);
  return Number.isNaN(km) ? Infinity : km;
}

/**
 * Eggs grouped by distance, shortest first. Adventure Sync and gift eggs
 * share their distance's group (they're flagged on each Pokémon).
 */
export function groupEggs(eggs: EggPokemon[]): EggGroup[] {
  const groups = new Map<string, EggPokemon[]>();
  for (const egg of eggs) groups.set(egg.eggType, [...(groups.get(egg.eggType) ?? []), egg]);
  return [...groups.entries()]
    .map(([eggType, list]) => ({ eggType, eggs: list }))
    .sort((a, b) => distance(a.eggType) - distance(b.eggType));
}

/** The current egg pool from ScrapedDuck, grouped by distance. `null` during an outage. */
export async function getEggs(): Promise<EggGroup[] | null> {
  const eggs = await fetchJson<EggPokemon[]>(EGGS_URL, { source: "getEggs", revalidate: 600 });
  if (!Array.isArray(eggs)) return null;
  return groupEggs(
    eggs
      .filter((egg) => egg && typeof egg.eggType === "string")
      // Linked here, on the server, so the Pokédex index isn't sent to the browser.
      .map((egg) => ({ ...egg, href: pokedexHrefForName(egg.name, egg.image) })),
  );
}
