// "leak-duck" (github.com/pokelitee/leak-duck) is the scraper project's own
// name, a pun on LeekDuck.com, where its data comes from. Not a misspelling.
import * as Sentry from "@sentry/nextjs";
import { LeakDuckEvent, LeakDuckPokemon, ShiniesProps } from "@/interfaces/interfaces";
import { fetchJson } from "./fetchJson";
import { findPokemonByName } from "./pokedex";
import { shinyFromDex, shinyFromImage, toShinyIconUrl } from "./shinyTiles";

export const LEAK_DUCK_EVENTS_URL = "https://pokelitee.github.io/leak-duck/events.json";

/**
 * Current and upcoming events from leak-duck, which, unlike ScrapedDuck,
 * includes each event page's bonus text. Resolves to `null` during an outage.
 */
export async function getLeakDuckEvents(): Promise<LeakDuckEvent[] | null> {
  const byCategory = await fetchJson<Record<string, LeakDuckEvent[]>>(LEAK_DUCK_EVENTS_URL, {
    source: "getLeakDuckEvents",
    revalidate: 600,
  });
  if (!byCategory || typeof byCategory !== "object") return null;
  return Object.values(byCategory).filter(Array.isArray).flat();
}

/** A LeekDuck event URL compared loosely: case and a trailing slash don't matter. */
export function normalizeEventUrl(url: string) {
  return url.trim().toLowerCase().replace(/\/+$/, "");
}

/**
 * The leak-duck entry for a ScrapedDuck event. Both feeds mirror LeekDuck,
 * so ScrapedDuck's `link` and leak-duck's `article_url` are the same page.
 */
export function findLeakDuckEvent(link: string, events: LeakDuckEvent[] | null): LeakDuckEvent | null {
  if (!events || !link) return null;
  const target = normalizeEventUrl(link);
  return events.find((event) => typeof event?.article_url === "string" && normalizeEventUrl(event.article_url) === target) ?? null;
}

// A capitalised word of a Pokémon name, e.g. "Mr.", "Nidoran♀", "Farfetch’d".
const WORD = "\\p{Lu}[\\p{L}\\p{N}'’.\\-♀♂]*";
const SHINY_NAME = new RegExp(`Shiny (${WORD}(?: ${WORD})*)`, "gu");
// "Paras, Combee, and Cutiefly attracted to … will have an increased chance to be Shiny"
const LISTED_FIRST = new RegExp(
  `^(${WORD}(?:(?:, and |, | and )${WORD})*) \\p{Ll}.*(?:increased chance|more likely) to be Shiny`,
  "u",
);
// Shiny mentions that aren't boosted odds.
const NOT_A_BOOST = /first time|coin bag/i;

function isBoostLine(line: string) {
  return /shiny/i.test(line) && /increased|more likely/i.test(line) && !NOT_A_BOOST.test(line);
}

/** Pokémon named as Shiny in a bonus line. "Shiny Pokémon" names nobody. */
export function namesInLine(line: string): string[] {
  if (NOT_A_BOOST.test(line)) return [];
  const named = [...line.matchAll(SHINY_NAME)].map((match) => match[1]);
  const listed = LISTED_FIRST.exec(line)?.[1].split(/, and |, | and /) ?? [];
  return [...named, ...listed].filter((name) => !/^pok[eé]mon$/i.test(name));
}

function section(event: LeakDuckEvent, name: string): LeakDuckPokemon[] {
  const list = event.details?.[name];
  return Array.isArray(list)
    ? list.filter((item): item is LeakDuckPokemon => typeof item === "object" && item !== null)
    : [];
}

function shinyNames(pokemon: LeakDuckPokemon[]) {
  return pokemon.filter((p) => p.shiny_available).map((p) => p.name);
}

/** Sections an event-wide boost ("Increased Shiny chance") applies to. */
function eventWideSections(line: string, event: LeakDuckEvent) {
  const sections = ["features", "spawns"];
  if (/raid/i.test(line) || /raid/i.test(event.category)) sections.push("raids");
  if (/hatch|egg/i.test(line)) sections.push("eggs");
  return sections;
}

function toDateString(time: number | string) {
  return typeof time === "number" ? new Date(time * 1000).toISOString() : time;
}

/**
 * The windows a boost is live in. "During event hours" on an event spanning
 * several days means those hours on each day, not the nights between them.
 */
export function boostWindows(start: string, end: string, duringEventHours: boolean) {
  const whole = [{ start, end }];
  if (!duringEventHours) return whole;

  const [startDay, startTime] = start.split("T");
  const [endDay, endTime] = end.split("T");
  if (!startTime || !endTime || startDay >= endDay || startTime >= endTime) return whole;

  const windows: { start: string; end: string }[] = [];
  // Capped so a bad date can't loop for long.
  for (let day = startDay; day <= endDay && windows.length < 31; day = nextDay(day)) {
    windows.push({ start: `${day}T${startTime}`, end: `${day}T${endTime}` });
  }
  return windows.length ? windows : whole;
}

function nextDay(day: string) {
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "9999-12-31";
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function findIndexed(name: string) {
  const plain = name.replace(/’/g, "'");
  return findPokemonByName(plain) ?? findPokemonByName(plain.replace(/\.+$/, ""));
}

/** The event's own listing for a name, preferring the Shiny section's image. */
function findListed(event: LeakDuckEvent, name: string) {
  const sections = ["shiny", ...Object.keys(event.details ?? {}).filter((s) => s !== "shiny")];
  const all = sections.flatMap((s) => section(event, s)).filter((p) => p.asset_url);
  const base = name.replace(/\.+$/, "");
  return (
    all.find((p) => p.name === base) ?? all.find((p) => p.name.startsWith(`${base} `)) ?? null
  );
}

// Reported once per server instance, not on every revalidation.
const reportedUnknown = new Set<string>();

function reportUnknown(name: string, event: LeakDuckEvent) {
  if (reportedUnknown.has(name)) return;
  reportedUnknown.add(name);
  Sentry.captureMessage(`Boosted shiny not found: ${name}`, {
    level: "warning",
    fingerprint: ["boosted-shiny-unknown", name],
    extra: { event: event.title },
  });
}

function tile(name: string, event: LeakDuckEvent, window: { start: string; end: string }) {
  const pokemon = findIndexed(name);
  if (pokemon) {
    return shinyFromDex(pokemon.dexNr, pokemon.name, window.start, window.end, event.title);
  }
  const listed = findListed(event, name);
  if (listed?.asset_url) {
    const image = toShinyIconUrl(listed.asset_url);
    return shinyFromImage(listed.name, image, window.start, window.end, event.title);
  }
  reportUnknown(name, event);
  return null;
}

/** Boosted shinies for one event, one tile per Pokémon and window. */
function boostsForEvent(event: LeakDuckEvent): ShiniesProps[] {
  // In-person city events (Tours, Safaris, GO Fest cities) aren't boosted for most players.
  if (!event.is_local_time || !event.start_time || !event.end_time) return [];

  const lines = (event.details?.bonuses ?? []).filter(
    (line): line is string => typeof line === "string",
  );
  const boostLines = lines.filter(isBoostLine);
  const isCommunityDay = event.category === "Community Day";
  if (!boostLines.length && !isCommunityDay) return [];

  const names = new Set<string>();
  // Some pages list "Shiny Abra", "Shiny Aipom" … as separate lines, so
  // once an event has a boost line, every line's Shiny names count.
  if (boostLines.length) lines.flatMap(namesInLine).forEach((name) => names.add(name));

  for (const line of boostLines.filter((l) => namesInLine(l).length === 0)) {
    for (const s of eventWideSections(line, event)) {
      shinyNames(section(event, s)).forEach((name) => names.add(name));
    }
  }

  if (isCommunityDay) {
    // Featured spawns are boosted. `features` can list other Pokémon (e.g.
    // a recap's raid bosses), so it's only a fallback.
    const spawns = shinyNames(section(event, "spawns"));
    (spawns.length ? spawns : shinyNames(section(event, "features"))).forEach((name) =>
      names.add(name),
    );
  }

  const windows = boostWindows(
    toDateString(event.start_time),
    toDateString(event.end_time),
    boostLines.some((line) => /during event hours/i.test(line)),
  );

  return windows.flatMap((window) =>
    [...names].flatMap((name) => tile(name, event, window) ?? []),
  );
}

/** Every Pokémon with boosted shiny odds in leak-duck's events, any time. */
export function shinyBoostsFromLeakDuck(events: LeakDuckEvent[]): ShiniesProps[] {
  return events.flatMap(boostsForEvent);
}
