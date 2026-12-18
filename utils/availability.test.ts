// @vitest-environment node
import * as Sentry from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import { makeEvent } from "@/test/fixtures/events";
import { EVENTS_URL, RAIDS_URL, leakEvents, liveFeeds, scrapedEvents } from "@/test/fixtures/liveFeeds";
import { mockFetch } from "@/test/mockFetch";
import type { EggPokemon } from "@/interfaces/interfaces";
import { AvailabilitySources, availabilityFor, familyAvailability, joinEventFeeds } from "./availability";
import { EGGS_URL } from "./getEggs";
import { getAvailabilitySources } from "./getAvailability";
import { ROCKET_URL } from "./getRocketLineups";
import { LEAK_DUCK_EVENTS_URL } from "./leakDuck";
import { findPokemonById } from "./pokedex";

type Routes = Parameters<typeof mockFetch>[0];

async function sources(overrides: Routes = {}) {
  mockFetch(liveFeeds(overrides));
  return getAvailabilitySources();
}

const dexOf = (id: string) => findPokemonById(id)!.dexNr;
const summary = (entries: { label: string; detail: string }[]) => entries.map((e) => `${e.label} · ${e.detail}`);

describe("availabilityFor, with live feeds", () => {
  it("reads every feed without reporting a failure", async () => {
    const all = await sources();
    expect(availabilityFor({ dexNr: dexOf("DIALGA") }, all).unavailable).toEqual([]);
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it("lists a shadow raid boss", async () => {
    const { current } = availabilityFor({ dexNr: dexOf("DIALGA") }, await sources());
    expect(current).toContainEqual(
      expect.objectContaining({ source: "raids", label: "Shadow Dialga", detail: "Tier 5 Shadow raid", href: "/raids" }),
    );
  });

  it("lists a Mega raid on its base species' page", async () => {
    const { current } = availabilityFor({ dexNr: dexOf("SKARMORY") }, await sources());
    expect(summary(current)).toContain("Mega Skarmory · Mega raid");
  });

  it("lists regional forms on the species' page", async () => {
    const { current } = availabilityFor({ dexNr: dexOf("MEOWTH") }, await sources());
    expect(current).toContainEqual(
      expect.objectContaining({ source: "eggs", label: "Galarian Meowth", detail: "7 km egg", href: "/eggs" }),
    );
  });

  it("lists research rewards with their task", async () => {
    const { current } = availabilityFor({ dexNr: dexOf("CHARMANDER") }, await sources());
    expect(current).toContainEqual(
      expect.objectContaining({ source: "research", label: "Charmander", detail: "Power up Pokémon 3 times" }),
    );
  });

  it("lists only the Pokémon you can catch after a Rocket battle", async () => {
    const all = await sources();
    expect(summary(availabilityFor({ dexNr: dexOf("CHARMANDER") }, all).current)).toContain(
      "Shadow Charmander · After beating a Male Grunt",
    );
    // The same grunt uses Charmeleon, but you can't catch it.
    expect(availabilityFor({ dexNr: dexOf("CHARMELEON") }, all).current.filter((e) => e.source === "rocket")).toEqual([]);
  });

  it("lists an event's wild spawns, with shininess from its shiny section", async () => {
    const { events } = availabilityFor({ dexNr: dexOf("EEVEE") }, await sources());
    const party = events.find((event) => event.name === "10th Anniversary Party");
    expect(party).toMatchObject({
      eventID: "10th-anniversary-party",
      start: "2026-07-04T10:00:00",
      entries: [{ section: "Wild spawns", label: "Eevee", canBeShiny: true }],
    });
  });

  it("lists an event's shadow Pokémon", async () => {
    const { events } = availabilityFor({ dexNr: dexOf("DEWPIDER") }, await sources());
    expect(events[0].entries).toEqual([expect.objectContaining({ section: "Shadow (Team GO Rocket)", label: "Dewpider" })]);
  });

  it("doesn't count an event move as a way to get a Pokémon", async () => {
    // Charizard is only in the 10th Anniversary Party's moves section.
    const { events } = availabilityFor({ dexNr: dexOf("CHARIZARD") }, await sources());
    expect(events).toEqual([]);
  });

  it("leaves out in-person events", async () => {
    const { events } = availabilityFor({ dexNr: dexOf("GRIMER") }, await sources());
    expect(events.map((event) => event.name)).toContain("Pokémon GO Tour: Alola - Global 2027");
    expect(events.map((event) => event.name)).not.toContain("Pokémon GO Tour: Alola - Kaohsiung 2027");
  });

  it("is empty for a Pokémon that's nowhere right now", async () => {
    expect(availabilityFor({ dexNr: dexOf("MEWTWO") }, await sources())).toEqual({
      current: [],
      events: [],
      unavailable: [],
    });
  });

  it.each([
    ["raids", RAIDS_URL],
    ["eggs", EGGS_URL],
    ["rocket", ROCKET_URL],
    ["events", LEAK_DUCK_EVENTS_URL],
    ["events", EVENTS_URL],
  ])("names the %s feed as unavailable when it's down, and keeps the rest", async (feed, url) => {
    const all = await sources({ [url]: new TypeError("fetch failed") });
    const result = availabilityFor({ dexNr: dexOf("CHARMANDER") }, all);
    expect(result.unavailable).toEqual([feed]);
    expect(result.current.some((entry) => entry.source === "research")).toBe(true);
  });
});

describe("availabilityFor, with a counts rule", () => {
  it("only lists the listings the rule counts", async () => {
    const all = await sources();
    const { current } = availabilityFor({ dexNr: dexOf("MEOWTH"), counts: (name) => name === "Galarian Meowth" }, all);
    expect(current.map((entry) => entry.label)).toEqual(["Galarian Meowth"]);
  });
});

describe("joinEventFeeds", () => {
  it("pairs ScrapedDuck events with their leak-duck pages and drops the rest", () => {
    const lonely = makeEvent({ link: "https://leekduck.com/events/not-in-leak-duck/" });
    const joined = joinEventFeeds([scrapedEvents[0], lonely], leakEvents)!;
    expect(joined).toHaveLength(1);
    expect(joined[0].leak.title).toBe(scrapedEvents[0].name);
  });

  it("is null when either feed is down", () => {
    expect(joinEventFeeds(null, leakEvents)).toBeNull();
    expect(joinEventFeeds(scrapedEvents, null)).toBeNull();
  });
});

describe("familyAvailability", () => {
  it("lists where to get Charizard's pre-evolutions, nearest first", async () => {
    const family = familyAvailability("CHARIZARD", await sources());
    // Charmeleon is nowhere today, so only Charmander is listed.
    expect(family.map((ancestor) => ancestor.name)).toEqual(["Charmander"]);
    expect(summary(family[0].current)).toEqual([
      "Charmander · 1 km egg",
      "Charmander · Power up Pokémon 3 times",
      "Shadow Charmander · After beating a Male Grunt",
    ]);
  });

  it("finds a baby Pokémon in eggs", async () => {
    const family = familyAvailability("SNORLAX", await sources());
    expect(family[0]).toMatchObject({ name: "Munchlax", current: [expect.objectContaining({ detail: "5 km egg" })] });
  });

  it("is empty for a Pokémon with no pre-evolution", async () => {
    expect(familyAvailability("CHARMANDER", await sources())).toEqual([]);
  });

  it("leaves out a form that evolves into another species", async () => {
    // Live 7 km eggs have Galarian Meowth, which becomes Perrserker, not Persian.
    const family = familyAvailability("PERSIAN", await sources());
    const labels = family.flatMap((a) => [...a.current.map((e) => e.label), ...a.events.flatMap((e) => e.entries.map((x) => x.label))]);
    expect(labels).not.toContain("Galarian Meowth");
    // Alolan Meowth (Pokémon GO Tour eggs) does become a Persian.
    expect(labels).toContain("Alolan Meowth");
  });

  it("only counts the form that evolves, for a form-only evolution", async () => {
    const family = familyAvailability("PERRSERKER", await sources());
    const labels = family.flatMap((a) => [...a.current.map((e) => e.label), ...a.events.flatMap((e) => e.entries.map((x) => x.label))]);
    expect(new Set(labels)).toEqual(new Set(["Galarian Meowth"]));
  });

  // Built here: today's feeds have no Zigzagoon, Mime Jr. or Farfetch'd.
  const egg = (name: string): EggPokemon => ({
    name,
    eggType: "7 km",
    isAdventureSync: false,
    isGiftExchange: false,
    image: "https://example.test/egg.png",
    canBeShiny: false,
    combatPower: { min: 1, max: 2 },
    rarity: 1,
  });
  const eggsOnly = (...names: string[]): AvailabilitySources => ({
    raids: null,
    maxBattles: null,
    eggs: [{ eggType: "7 km", eggs: names.map(egg) }],
    research: null,
    rocket: null,
    events: null,
  });
  const familyLabels = (id: string, all: AvailabilitySources) =>
    familyAvailability(id, all).map((a) => [a.name, a.current.map((e) => e.label)]);

  it("carries a region up the family", () => {
    expect(familyLabels("OBSTAGOON", eggsOnly("Zigzagoon", "Galarian Zigzagoon"))).toEqual([
      ["Zigzagoon", ["Galarian Zigzagoon"]],
    ]);
  });

  it("stops at an ancestor without the region's form", () => {
    // Mr. Rime comes from Galarian Mr. Mime; a Mime Jr. hatches into a Kanto Mr. Mime.
    expect(familyLabels("MR_RIME", eggsOnly("Mime Jr.", "Galarian Mr. Mime"))).toEqual([
      ["Mr. Mime", ["Galarian Mr. Mime"]],
    ]);
  });

  it("matches a form name written with LeekDuck's curly apostrophe", () => {
    expect(familyLabels("SIRFETCHD", eggsOnly("Galarian Farfetch’d", "Farfetch’d"))).toEqual([
      ["Farfetch'd", ["Galarian Farfetch’d"]],
    ]);
  });
});
