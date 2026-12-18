import { GameEvent, PokemonData } from "@/interfaces/interfaces";
import { cpAt } from "./cp";
import { typeNames } from "./pokemonForms";
import { TypeMultiplier, defensiveProfile } from "./typeEffectiveness";

/** Text for the preview images, whose font (Geist Regular) has no ♀ or ♂. */
export function cardText(text: string) {
  return text.replace(/♀/g, " (F)").replace(/♂/g, " (M)");
}

export interface PokemonCard {
  name: string;
  dexNr: number;
  generation: number;
  types: string[];
  /** Level 20 CP range, 10/10/10 to 15/15/15: a raid or egg catch. */
  raidCp: { min: number; max: number };
  /** The same at level 25: a weather-boosted raid catch. */
  boostedCp: { min: number; max: number };
  /** Its three biggest weaknesses; ties keep the type chart's order. */
  weakTo: TypeMultiplier[];
}

/** What a Pokémon's link-preview image shows. */
export function pokemonCard(pokemon: PokemonData): PokemonCard {
  const { stats } = pokemon;
  const types = typeNames(pokemon);
  return {
    name: cardText(pokemon.names.English),
    dexNr: pokemon.dexNr,
    generation: pokemon.generation,
    types,
    raidCp: { min: cpAt(stats, 20, 10), max: cpAt(stats, 20) },
    boostedCp: { min: cpAt(stats, 25, 10), max: cpAt(stats, 25) },
    weakTo: defensiveProfile(types).weak.slice(0, 3),
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The calendar date written in a ScrapedDuck time, read literally (not shifted into the server's time zone). */
function calendarDate(value: string | null | undefined) {
  const match = value ? /^(\d{4})-(\d{2})-(\d{2})/.exec(value) : null;
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1) return null;
  return { year, month: MONTHS[month - 1], day, weekday: WEEKDAYS[date.getUTCDay()], key: match[0] };
}

/** An event's dates for its preview image: "Sat 19 Dec 2026", "17 Dec – 21 Dec 2026", "Dates TBA". */
export function eventDates(start: string | null | undefined, end: string | null | undefined): string {
  const from = calendarDate(start);
  const to = calendarDate(end);
  if (!from) return "Dates TBA";
  if (!to || to.key === from.key) return `${from.weekday} ${from.day} ${from.month} ${from.year}`;
  if (to.year === from.year) return `${from.day} ${from.month} – ${to.day} ${to.month} ${to.year}`;
  return `${from.day} ${from.month} ${from.year} – ${to.day} ${to.month} ${to.year}`;
}

/** What an event's link-preview image shows. */
export function eventCard(event: GameEvent) {
  return { name: cardText(event.name), heading: cardText(event.heading), dates: eventDates(event.start, event.end) };
}

/** An image's type from its first bytes: hosts don't always label images correctly. */
export function sniffImageType(bytes: Uint8Array): "image/png" | "image/jpeg" | null {
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (png.every((byte, i) => bytes[i] === byte)) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  return null;
}

/**
 * An image as a data: URL for the preview renderer, which reads only PNG
 * and JPEG (not WebP). The type comes from the bytes, not the header.
 * `null` on any failure, so the card is drawn without it.
 */
export async function fetchImageDataUrl(url: string | null | undefined, revalidate: number): Promise<string | null> {
  if (!url) return null;
  try {
    const response = await fetch(url, { next: { revalidate } });
    if (!response.ok) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    const type = sniffImageType(bytes);
    return type ? `data:${type};base64,${bytes.toString("base64")}` : null;
  } catch {
    return null;
  }
}
