import { fetchJson } from "./fetchJson";

export const RELEASED_SHINIES_URL = "https://pogoapi.net/api/v1/shiny_pokemon.json";

export interface ReleasedShinies {
  /** Dex numbers whose regular shiny is released. */
  species: Set<number>;
  /** Dex numbers whose Alolan shiny is released (the only regional forms PoGoAPI tracks). */
  alolan: Set<number>;
}

/**
 * Shinies released in Pokémon GO, from PoGoAPI. Used to fill in research
 * shininess, which the research feeds currently report as never shiny.
 * Empty during an outage.
 */
export async function getReleasedShinies(): Promise<ReleasedShinies> {
  const shinies = await fetchJson<Record<string, { id?: unknown; alolan_shiny?: unknown }>>(
    RELEASED_SHINIES_URL,
    { source: "getReleasedShinies", revalidate: 86_400 },
  );
  const entries = shinies && typeof shinies === "object" ? Object.values(shinies) : [];
  const valid = entries.filter((entry) => Number.isInteger(Number(entry?.id)) && Number(entry?.id) > 0);
  return {
    species: new Set(valid.map((entry) => Number(entry.id))),
    alolan: new Set(valid.filter((entry) => entry.alolan_shiny === true).map((entry) => Number(entry.id))),
  };
}
