import pokemonIndex from "@/data/pokemonIndex.json";
import { PokemonDataMin } from "@/interfaces/interfaces";

/** The local Pokédex index, sorted by dex number. */
export const pokedex: PokemonDataMin[] = pokemonIndex;

const byId = new Map(pokedex.map((pokemon) => [pokemon.id, pokemon]));
const byDexNr = new Map(pokedex.map((pokemon) => [pokemon.dexNr, pokemon]));
const byName = new Map(pokedex.map((pokemon) => [pokemon.name.toLowerCase(), pokemon]));

/** Pokédex page for an API id, e.g. `MR_MIME` → `/pokemon/mr_mime`. */
export function pokemonHref(id: string) {
  return `/pokemon/${id.toLowerCase()}`;
}

/** Slugs the detail page accepts: lowercase API ids. */
export function isPokemonSlug(slug: string) {
  return /^[a-z0-9_]+$/i.test(slug);
}

export function findPokemonById(id: string) {
  return byId.get(id.toUpperCase());
}

export function findPokemonByDexNr(dexNr: number) {
  return byDexNr.get(dexNr);
}

/**
 * The Pokémon before and after a dex number in the local index, skipping
 * numbers the API has no entry for (e.g. #902). `null` at either end.
 */
export function dexNeighbours(dexNr: number): { previous: PokemonDataMin | null; next: PokemonDataMin | null } {
  return {
    previous: pokedex.findLast((pokemon) => pokemon.dexNr < dexNr) ?? null,
    next: pokedex.find((pokemon) => pokemon.dexNr > dexNr) ?? null,
  };
}

/** Looks up an English display name, e.g. "Mr. Mime", case-insensitively. */
export function findPokemonByName(name: string) {
  return byName.get(name.toLowerCase());
}

const FORM_PREFIX = /^(Alolan|Galarian|Hisuian|Paldean)\s+/;

/**
 * The index entry for a LeekDuck display name, and how it matched: the
 * name itself, a regional or variant form ("Alolan Grimer", "Indeedee
 * (Male)") of a species, or a costume ("Zubat wearing a top hat").
 */
export function findSpecies(
  name: string,
): { pokemon: PokemonDataMin; match: "exact" | "form" | "costume" } | null {
  const plain = name.replace(/’/g, "'").trim();
  const exact = findPokemonByName(plain);
  if (exact) return { pokemon: exact, match: "exact" };

  const form = plain.replace(FORM_PREFIX, "").replace(/\s*\(.*\)$/, "");
  const costume = form.replace(/\s+wearing\s.*$/, "");
  const species = costume !== plain ? findPokemonByName(costume) : undefined;
  if (!species) return null;
  return { pokemon: species, match: costume !== form ? "costume" : "form" };
}

/**
 * The dex number in a LeekDuck or pokemon-go-api image file name, from
 * their naming schemes: `pokemon_icon_025_00.png`,
 * `poke_capture_0774_011_….png` and `pm702.cWINTER_2024.icon.png`.
 * `null` for anything else.
 */
export function dexFromImageUrl(url: string | null | undefined): number | null {
  if (!url) return null;
  const match = /(?:^|\/)(?:pokemon_icon_|poke_capture_)0*(\d+)_|(?:^|\/)pm0*(\d+)\./.exec(url);
  const dexNr = match ? Number(match[1] ?? match[2]) : 0;
  return dexNr > 0 ? dexNr : null;
}

export type SpeciesMatch = "exact" | "form" | "costume" | "image" | "prefix";

/**
 * The index entry for a feed's display name, trying in turn:
 *
 * 1. the name itself, a form or a costume ({@link findSpecies});
 * 2. the dex number in the feed's image URL ("Holiday Attire Dedenne",
 *    "Unown A", "Spinda 6");
 * 3. the name without its leading words ("Winter Attire Paldean Wooper",
 *    "Armored Mewtwo", "Mega Skarmory").
 *
 * The last step comes last because it's the loosest: an exact name always wins.
 */
export function resolveSpecies(
  name: string,
  image?: string | null,
): { pokemon: PokemonDataMin; match: SpeciesMatch } | null {
  const species = findSpecies(name);
  if (species) return species;

  const dexNr = dexFromImageUrl(image);
  const byImage = dexNr === null ? undefined : findPokemonByDexNr(dexNr);
  if (byImage) return { pokemon: byImage, match: "image" };

  const words = name.replace(/’/g, "'").trim().split(/\s+/);
  for (let i = 1; i < words.length; i++) {
    const rest = words.slice(i).join(" ");
    // A single letter ("Unown A" → "A") or "Pokémon" names nobody.
    if (rest.length < 2 || /^pok[eé]mon$/i.test(rest)) continue;
    const found = findSpecies(rest);
    if (found) return { pokemon: found.pokemon, match: "prefix" };
  }
  return null;
}

/**
 * The Pokédex page for a feed's display name, e.g. "Bulbasaur". Forms
 * and costumes link to their species' page. Pass the feed's image so names
 * the index can't read ("Holiday Attire Dedenne") still link. `null` if
 * neither identifies the Pokémon.
 */
export function pokedexHrefForName(name: string, image?: string | null): string | null {
  const species = resolveSpecies(name, image);
  return species ? pokemonHref(species.pokemon.id) : null;
}
