import { GameEvent, LeakDuckEvent, LeakDuckPokemon } from "@/interfaces/interfaces";
import { findLeakDuckEvent } from "./leakDuck";
import { pokedexHrefForName } from "./pokedex";

export interface EventPokemon {
  name: string;
  image: string | null;
  canBeShiny: boolean;
  /** Pokédex page, when the index knows the Pokémon. */
  href: string | null;
}

export interface EventSection {
  key: string;
  title: string;
  pokemon: EventPokemon[];
}

export interface EventContent {
  /** LeekDuck's summary, one paragraph per line. */
  description: string[];
  bonuses: string[];
  sections: EventSection[];
  /** Where the details came from; `null` when leak-duck has no page for the event (or is down). */
  source: "leak-duck" | null;
}

/** Sections in the order the page shows them. Others that list Pokémon follow. */
const SECTION_TITLES: Record<string, string> = {
  features: "Featured Pokémon",
  spawns: "Wild encounters",
  raids: "Raids",
  eggs: "Eggs",
  research: "Research rewards",
  "max-battles": "Max Battles",
  shadow: "Shadow Pokémon",
  moves: "Can learn an event-exclusive move",
  shiny: "Shiny Pokémon",
};

const titleCase = (key: string) =>
  key
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const plainName = (name: string) => name.replace(/’/g, "'").trim().toLowerCase();

function pokemonIn(list: unknown): LeakDuckPokemon[] {
  return Array.isArray(list)
    ? list.filter(
        (item): item is LeakDuckPokemon =>
          typeof item === "object" && item !== null && typeof item.name === "string" && item.name.trim() !== "",
      )
    : [];
}

const EMPTY: EventContent = { description: [], bonuses: [], sections: [], source: null };

/**
 * An event page's details from leak-duck: its summary, bonuses and the
 * Pokémon in each section. The feeds are joined on the LeekDuck page URL.
 */
export function eventContent(event: GameEvent, leakDuck: LeakDuckEvent[] | null): EventContent {
  const leak = findLeakDuckEvent(event.link, leakDuck);
  if (!leak) return EMPTY;

  const details = leak.details ?? {};
  const shiny = new Set(pokemonIn(details.shiny).map((pokemon) => plainName(pokemon.name)));

  const known = Object.keys(SECTION_TITLES);
  const others = Object.keys(details).filter((key) => key !== "bonuses" && !known.includes(key));
  const sections = [...known, ...others].flatMap((key) => {
    const pokemon = pokemonIn(details[key]).map((item) => ({
      name: item.name,
      image: item.asset_url ?? null,
      canBeShiny: item.shiny_available === true || shiny.has(plainName(item.name)),
      href: pokedexHrefForName(item.name, item.asset_url),
    }));
    return pokemon.length ? [{ key, title: SECTION_TITLES[key] ?? titleCase(key), pokemon }] : [];
  });

  const bonuses = Array.isArray(details.bonuses)
    ? details.bonuses.filter((line): line is string => typeof line === "string" && line.trim() !== "")
    : [];
  const description =
    typeof leak.description === "string"
      ? leak.description.split("\n").map((line) => line.trim()).filter(Boolean)
      : [];

  return { description, bonuses, sections, source: "leak-duck" };
}

/**
 * A search-result summary: the first line of the description, cut at a
 * word at most `max` characters long. LeekDuck's text is full of "p.m.",
 * so it never cuts at the first full stop.
 */
export function metaDescription(description: string[], max = 160): string | null {
  const first = description[0]?.trim();
  if (!first) return null;
  if (first.length <= max) return first;
  const cut = first.slice(0, max - 1);
  const atWord = cut.includes(" ") ? cut.slice(0, cut.lastIndexOf(" ")) : cut;
  return `${atWord.replace(/[\s,;:–-]+$/, "")}…`;
}
