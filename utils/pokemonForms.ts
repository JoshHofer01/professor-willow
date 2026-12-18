import { PokemonData, PokemonType, Stats } from "@/interfaces/interfaces";

/** A form with its own stats or typing, e.g. Alolan Golem or Dialga (Origin Forme). */
export interface PokemonForm {
  /** The API's form id, e.g. `GOLEM_ALOLA`. */
  key: string;
  name: string;
  stats: Stats;
  types: string[];
}

type Typed = { primaryType?: PokemonType | null; secondaryType?: PokemonType | null };

/** English type names, e.g. ["Fire", "Flying"]. */
export function typeNames(pokemon: Typed): string[] {
  return [pokemon.primaryType, pokemon.secondaryType]
    .map((type) => type?.names?.English)
    .filter((name): name is string => Boolean(name));
}

const sameStats = (a: Stats, b: Stats) =>
  a.attack === b.attack && a.defense === b.defense && a.stamina === b.stamina;

// Keep in step with formName in scripts/getPokemonMin.mjs.
const REGIONS: Record<string, string> = { ALOLA: "Alolan", GALARIAN: "Galarian", HISUIAN: "Hisuian", PALDEA: "Paldean" };

/**
 * A form's name as players say it. The API names some forms exactly like
 * their base form (`WOOPER_PALDEA` is just "Wooper"), so those are named
 * from their form id: "Paldean Wooper", "Wormadam (Trash)".
 */
export function formName(baseId: string, baseName: string, key: string, name: string | undefined): string {
  if (name && name !== baseName) return name;
  const suffix = key.startsWith(`${baseId}_`) ? key.slice(baseId.length + 1) : key;
  if (REGIONS[suffix]) return `${REGIONS[suffix]} ${baseName}`;
  const words = suffix.split("_").map((word) => word.charAt(0) + word.slice(1).toLowerCase());
  return `${baseName} (${words.join(" ")})`;
}

/**
 * The base form, then every entry of `regionForms` whose stats or typing
 * differ from it. The API also lists entries identical to the base (e.g.
 * `HO_OH_S`), which would only repeat the base form's numbers.
 */
export function distinctForms(pokemon: PokemonData): PokemonForm[] {
  const base: PokemonForm = {
    key: pokemon.formId ?? pokemon.id,
    name: pokemon.names.English,
    stats: pokemon.stats,
    types: typeNames(pokemon),
  };

  // The API sends [] instead of {} when there are none.
  const regionForms = Array.isArray(pokemon.regionForms) ? {} : (pokemon.regionForms ?? {});
  const others = Object.entries(regionForms)
    .filter(([, form]) => form?.stats)
    .map(([key, form]) => ({
      key,
      name: formName(pokemon.id, base.name, key, form.names?.English),
      stats: form.stats,
      types: typeNames(form),
    }))
    .filter((form) => form.types.length > 0)
    .filter((form) => !sameStats(form.stats, base.stats) || form.types.join("/") !== base.types.join("/"));

  return [base, ...others];
}

/** Forms grouped by typing: forms with the same types share weaknesses. */
export function distinctTypings(forms: PokemonForm[]): { types: string[]; names: string[] }[] {
  const groups = new Map<string, { types: string[]; names: string[] }>();
  for (const form of forms) {
    const key = form.types.join("/");
    const group = groups.get(key) ?? { types: form.types, names: [] };
    group.names.push(form.name);
    groups.set(key, group);
  }
  return [...groups.values()];
}
