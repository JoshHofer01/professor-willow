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
 * The Pokédex page for a LeekDuck display name, e.g. "Bulbasaur". Forms
 * and costumes link to their species' page. `null` if the index doesn't
 * know the Pokémon.
 */
export function pokedexHrefForName(name: string): string | null {
  const species = findSpecies(name);
  return species ? pokemonHref(species.pokemon.id) : null;
}
