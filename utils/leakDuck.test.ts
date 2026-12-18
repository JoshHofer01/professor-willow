// @vitest-environment node
import * as Sentry from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import leakDuckFixture from "@/test/fixtures/leakduck-events.json";
import { json, mockFetch } from "@/test/mockFetch";
import { LeakDuckEvent } from "@/interfaces/interfaces";
import {
  LEAK_DUCK_EVENTS_URL,
  boostWindows,
  findLeakDuckEvent,
  getLeakDuckEvents,
  normalizeEventUrl,
  namesInLine,
  shinyBoostsFromLeakDuck,
} from "./leakDuck";

const allEvents = Object.values(leakDuckFixture).flat() as LeakDuckEvent[];

function event(title: string) {
  const found = allEvents.find((e) => e.title === title);
  if (!found) throw new Error(`No fixture event "${title}"`);
  return found;
}

function boosts(title: string) {
  return shinyBoostsFromLeakDuck([event(title)]);
}

const names = (title: string) => [...new Set(boosts(title).map((s) => s.name))].sort();

function makeLeakDuckEvent(overrides: Partial<LeakDuckEvent>): LeakDuckEvent {
  return {
    title: "Test Event",
    category: "Event",
    article_url: "https://leekduck.com/events/test/",
    banner_url: "https://example.test/banner.jpg",
    description: "",
    is_local_time: true,
    start_time: "2026-05-01T10:00:00",
    end_time: "2026-05-03T20:00:00",
    details: {},
    ...overrides,
  };
}

describe("getLeakDuckEvents", () => {
  it("flattens the per-category lists into one list", async () => {
    mockFetch({ [LEAK_DUCK_EVENTS_URL]: json(leakDuckFixture) });
    const events = await getLeakDuckEvents();
    expect(events).toHaveLength(allEvents.length);
    expect(events?.map((e) => e.title)).toContain("Lunar New Year 2026");
  });

  it("ignores categories that aren't lists", async () => {
    mockFetch({ [LEAK_DUCK_EVENTS_URL]: json({ Event: [allEvents[0]], Broken: "oops" }) });
    expect(await getLeakDuckEvents()).toEqual([allEvents[0]]);
  });

  it("resolves to null on an HTTP error and reports it", async () => {
    mockFetch({ [LEAK_DUCK_EVENTS_URL]: json({}, { status: 503 }) });
    expect(await getLeakDuckEvents()).toBeNull();
    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
  });

  it("resolves to null when the network fails", async () => {
    mockFetch({ [LEAK_DUCK_EVENTS_URL]: new TypeError("fetch failed") });
    expect(await getLeakDuckEvents()).toBeNull();
  });
});

describe("namesInLine", () => {
  it("reads every 'Shiny <Name>' in a list", () => {
    expect(
      namesInLine("Increased chance to encounter Shiny Blitzle, Shiny Darumaka, and Shiny Gimmighoul"),
    ).toEqual(["Blitzle", "Darumaka", "Gimmighoul"]);
  });

  it("keeps multi-word names, gender symbols and punctuation", () => {
    expect(namesInLine("Increased chance to hatch Shiny Nidoran♀, Shiny Nidoran♂, and Shiny Cherubi")).toEqual([
      "Nidoran♀",
      "Nidoran♂",
      "Cherubi",
    ]);
    expect(namesInLine("Increased chance to encounter Shiny Mr. Mime")).toEqual(["Mr. Mime"]);
    expect(namesInLine("Increased chance to hatch Shiny Galarian Corsola wearing pink sunglasses")).toEqual([
      "Galarian Corsola",
    ]);
  });

  it("stops at footnote markers and lowercase words", () => {
    expect(namesInLine("Increased chance of encountering Shiny Luvdisc and Shiny Furfrou** from Raids")).toEqual([
      "Luvdisc",
      "Furfrou",
    ]);
  });

  it("reads lines that list the Pokémon first", () => {
    expect(
      namesInLine(
        "Paras, Combee, and Cutiefly attracted to regular Lure Modules will have an increased chance to be Shiny",
      ),
    ).toEqual(["Paras", "Combee", "Cutiefly"]);
  });

  it("names nobody in event-wide lines", () => {
    expect(namesInLine("Increased chance of encountering Shiny Pokémon during event hours")).toEqual([]);
    expect(namesInLine("Increased Shiny chance")).toEqual([]);
    expect(namesInLine("Event-themed Pokémon appearing in the wild are more likely to be Shiny.")).toEqual([]);
  });

  it("ignores Shiny mentions that aren't boosted odds", () => {
    expect(namesInLine("For the first time in Pokémon GO, you'll be able to hatch Shiny Varoom")).toEqual([]);
    expect(namesInLine("Chance to encounter Shiny Gimmighoul when using a Coin Bag*")).toEqual([]);
  });
});

describe("boostWindows", () => {
  it("returns the whole event when the boost isn't limited to event hours", () => {
    expect(boostWindows("2027-02-27T10:00:00", "2027-02-28T18:00:00", false)).toEqual([
      { start: "2027-02-27T10:00:00", end: "2027-02-28T18:00:00" },
    ]);
  });

  it("splits a multi-day event into its daily hours", () => {
    expect(boostWindows("2027-02-27T10:00:00", "2027-02-28T18:00:00", true)).toEqual([
      { start: "2027-02-27T10:00:00", end: "2027-02-27T18:00:00" },
      { start: "2027-02-28T10:00:00", end: "2027-02-28T18:00:00" },
    ]);
  });

  it("crosses month ends", () => {
    const windows = boostWindows("2027-02-28T10:00:00", "2027-03-01T18:00:00", true);
    expect(windows.map((w) => w.start)).toEqual(["2027-02-28T10:00:00", "2027-03-01T10:00:00"]);
  });

  it("keeps one window for single-day events and overnight hours", () => {
    const sameDay = { start: "2026-12-26T11:00:00", end: "2026-12-26T17:00:00" };
    expect(boostWindows(sameDay.start, sameDay.end, true)).toEqual([sameDay]);
    const overnight = { start: "2026-12-26T20:00:00", end: "2026-12-27T02:00:00" };
    expect(boostWindows(overnight.start, overnight.end, true)).toEqual([overnight]);
  });
});

describe("shinyBoostsFromLeakDuck", () => {
  it("boosts every Pokémon a bonus names, for the event's window", () => {
    const shinies = boosts("Lunar New Year 2026");
    expect(shinies.map((s) => s.name)).toEqual(["Blitzle", "Darumaka", "Gimmighoul"]);
    expect(shinies[0]).toMatchObject({
      href: "/pokemon/blitzle",
      startDate: "2026-02-17T10:00:00",
      endDate: "2026-02-21T20:00:00",
      eventName: "Lunar New Year 2026",
    });
  });

  it("reads names from bonus lines LeekDuck split apart", () => {
    expect(names("New Year's 2027")).toEqual(["Abra", "Aipom", "Popplio"]);
  });

  it("only boosts the hatch-day Pokémon, not the rest of the shiny list", () => {
    expect(names("Chingling Hatch Day")).toEqual(["Chingling"]);
  });

  it("matches Nidoran♀ and Nidoran♂ to the index and lists each once", () => {
    const shinies = boosts("Valentine's Day 2026");
    expect(shinies.map((s) => s.name).sort()).toEqual(["Cherubi", "Nidoran♀", "Nidoran♂"]);
    expect(shinies.find((s) => s.name === "Nidoran♀")?.href).toBe("/pokemon/nidoran_female");
    expect(shinies.find((s) => s.name === "Nidoran♂")?.href).toBe("/pokemon/nidoran_male");
  });

  it("uses the event's shiny image for forms the index doesn't know", () => {
    const corsola = boosts("Sustainability Week 2026").find((s) => s.name.startsWith("Galarian Corsola"));
    expect(corsola).toMatchObject({ name: "Galarian Corsola wearing pink sunglasses", href: null });
    expect(decodeURIComponent(corsola!.image)).toContain("pm222.fSPRING_2026.s.icon.png");
    expect(names("Sustainability Week 2026")).toEqual(
      ["Castform", "Galarian Corsola wearing pink sunglasses", "Lapras", "Togetic", "Trubbish"].sort(),
    );
  });

  it("includes lure-only boosts", () => {
    expect(names("Bug Out 2026")).toEqual(["Combee", "Cutiefly", "Paras"]);
  });

  it("expands event-wide boosts into the event's shiny-eligible wild Pokémon", () => {
    const shinies = names("10th Anniversary Party");
    expect(shinies).toEqual(
      [
        "Gimmighoul (10th Anniversary Coin)",
        "Cake Hat Pikachu",
        "Caterpie",
        "Eevee",
        "Hisuian Voltorb",
        "Party Hat Bulbasaur",
      ].sort(),
    );
    // The Coin Bag line is a chance to find one, not boosted odds.
    expect(shinies).not.toContain("Gimmighoul");
  });

  it("expands event-wide raid boosts into the raid bosses", () => {
    const raidDay = makeLeakDuckEvent({
      category: "Raid Day",
      details: {
        bonuses: ["Increased Shiny chance"],
        raids: [
          { name: "Luvdisc", asset_url: "https://example.test/370.png", shiny_available: true },
          { name: "Enamorus (Therian Forme)", asset_url: "https://example.test/905.png", shiny_available: false },
        ],
      },
    });
    expect(shinyBoostsFromLeakDuck([raidDay]).map((s) => s.name)).toEqual(["Luvdisc"]);
  });

  it("boosts named raid bosses", () => {
    expect(names("Therian Forme Enamorus Raid Day")).toEqual(["Furfrou", "Luvdisc"]);
  });

  it("splits 'during event hours' boosts into one window per day", () => {
    const shinies = boosts("Pokémon GO Tour: Alola - Global 2027");
    const diglett = shinies.filter((s) => s.name === "Alolan Diglett");
    expect(diglett.map((s) => [s.startDate, s.endDate])).toEqual([
      ["2027-02-27T10:00:00", "2027-02-27T18:00:00"],
      ["2027-02-28T10:00:00", "2027-02-28T18:00:00"],
    ]);
    expect(decodeURIComponent(diglett[0].image)).toContain("pokemon_icon_050_61_shiny.png");
    expect(shinies.map((s) => s.name)).not.toContain("Mimikyu");
    expect(new Set(shinies.map((s) => s.id)).size).toBe(shinies.length);
  });

  it("leaves out in-person city events", () => {
    expect(boosts("Pokémon GO Tour: Alola - Kaohsiung 2027")).toEqual([]);
  });

  it("ignores events whose only Shiny mention isn't a boost", () => {
    expect(boosts("Steeled Resolve: Taken Over")).toEqual([]);
  });

  it("boosts a Community Day's spawns, not unrelated features", () => {
    expect(names("December Community Day 2026")).toEqual(
      ["Alolan Vulpix", "Deino", "Frigibax", "Gible", "Grookey"].sort(),
    );
    expect(names("Grookey Community Day")).toEqual(["Grookey"]);
  });

  it("prefers a Community Day's spawns over shiny-eligible features", () => {
    const cd = makeLeakDuckEvent({
      category: "Community Day",
      details: {
        features: [{ name: "Kingambit", asset_url: "https://example.test/983.png", shiny_available: true }],
        spawns: [{ name: "Pawniard", asset_url: "https://example.test/624.png", shiny_available: true }],
      },
    });
    expect(shinyBoostsFromLeakDuck([cd]).map((s) => s.name)).toEqual(["Pawniard"]);
  });

  it("falls back to a Community Day's shiny-eligible features without spawns", () => {
    const cd = makeLeakDuckEvent({
      category: "Community Day",
      details: {
        features: [
          { name: "Scorbunny", asset_url: "https://example.test/813.png", shiny_available: true },
          { name: "Cinderace", asset_url: "https://example.test/815.png", shiny_available: false },
        ],
      },
    });
    expect(shinyBoostsFromLeakDuck([cd]).map((s) => s.name)).toEqual(["Scorbunny"]);
  });

  it("gives every tile in the whole feed a unique id", () => {
    const shinies = shinyBoostsFromLeakDuck(allEvents);
    expect(shinies.length).toBeGreaterThan(30);
    expect(new Set(shinies.map((s) => s.id)).size).toBe(shinies.length);
  });

  it("converts Unix times to UTC ISO strings", () => {
    const global = makeLeakDuckEvent({
      start_time: 1802998800,
      end_time: 1803000000,
      details: { bonuses: ["Increased chance to encounter Shiny Pikachu"] },
    });
    // Today only in-person events use Unix times (and are skipped), but a
    // global one must still get the right window.
    expect(shinyBoostsFromLeakDuck([global])).toEqual([
      expect.objectContaining({ startDate: "2027-02-19T01:00:00.000Z", endDate: "2027-02-19T01:20:00.000Z" }),
    ]);
  });

  it("skips and reports a name it can't place, once", () => {
    const unknown = makeLeakDuckEvent({
      details: { bonuses: ["Increased chance to encounter Shiny Zzyzxmon and Shiny Pikachu"] },
    });
    expect(shinyBoostsFromLeakDuck([unknown]).map((s) => s.name)).toEqual(["Pikachu"]);
    shinyBoostsFromLeakDuck([unknown]);
    expect(Sentry.captureMessage).toHaveBeenCalledTimes(1);
    expect(Sentry.captureMessage).toHaveBeenCalledWith(
      "Boosted shiny not found: Zzyzxmon",
      expect.objectContaining({ fingerprint: ["boosted-shiny-unknown", "Zzyzxmon"] }),
    );
  });

  it("doesn't throw on events with missing or malformed sections", () => {
    const broken = [
      makeLeakDuckEvent({ details: undefined as unknown as LeakDuckEvent["details"] }),
      makeLeakDuckEvent({ details: { bonuses: [42 as unknown as string], spawns: [null as never] } }),
      makeLeakDuckEvent({ category: "Community Day", details: { spawns: "oops" as never } }),
    ];
    expect(shinyBoostsFromLeakDuck(broken)).toEqual([]);
  });
});

describe("findLeakDuckEvent", () => {
  it("finds the leak-duck entry for a ScrapedDuck event by its LeekDuck URL", () => {
    // ScrapedDuck's link and leak-duck's article_url point at the same LeekDuck page.
    const found = findLeakDuckEvent("https://leekduck.com/events/december-communityday2026/", allEvents);
    expect(found?.title).toBe("December Community Day 2026");
  });

  it("ignores case and a missing trailing slash", () => {
    expect(findLeakDuckEvent("https://LeekDuck.com/events/december-communityday2026", allEvents)?.title).toBe(
      "December Community Day 2026",
    );
  });

  it("is null for an event leak-duck doesn't have, or during an outage", () => {
    expect(findLeakDuckEvent("https://leekduck.com/events/not-there/", allEvents)).toBeNull();
    expect(findLeakDuckEvent("https://leekduck.com/events/december-communityday2026/", null)).toBeNull();
  });

  it("skips malformed entries", () => {
    const events = [{ title: "Broken" }, ...allEvents] as LeakDuckEvent[];
    expect(findLeakDuckEvent("https://leekduck.com/events/december-communityday2026/", events)?.title).toBe(
      "December Community Day 2026",
    );
  });
});

describe("normalizeEventUrl", () => {
  it("lowercases and drops trailing slashes", () => {
    expect(normalizeEventUrl(" https://LeekDuck.com/events/X// ")).toBe("https://leekduck.com/events/x");
  });
});
