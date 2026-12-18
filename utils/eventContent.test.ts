// @vitest-environment node
import { describe, expect, it } from "vitest";
import { makeEvent } from "@/test/fixtures/events";
import { leakEvents } from "@/test/fixtures/liveFeeds";
import type { LeakDuckEvent } from "@/interfaces/interfaces";
import { eventContent, metaDescription } from "./eventContent";

const eventFor = (title: string) => {
  const leak = leakEvents.find((event) => event.title === title)!;
  return makeEvent({ name: title, link: leak.article_url });
};

describe("eventContent", () => {
  it("joins a ScrapedDuck event to its leak-duck page, ignoring case and the trailing slash", () => {
    const event = makeEvent({ link: "https://LeekDuck.com/events/december-communityday2026" });
    expect(eventContent(event, leakEvents).source).toBe("leak-duck");
  });

  it("gives the description one paragraph per line, and the bonuses", () => {
    const content = eventContent(eventFor("Lunar New Year 2026"), leakEvents);
    expect(content.description[0]).toBe("Celebrate the Lunar New Year with Pokémon GO’s 2026 event!");
    expect(content.description.length).toBeGreaterThan(1);
    expect(content.bonuses.length).toBeGreaterThan(0);
  });

  it("orders and titles the sections, with event moves and shadow Pokémon named for what they are", () => {
    const valentines = eventContent(eventFor("Valentine's Day 2026"), leakEvents);
    expect(valentines.sections.map((section) => section.title)).toEqual([
      "Featured Pokémon",
      "Wild encounters",
      "Raids",
      "Eggs",
      "Can learn an event-exclusive move",
      "Shiny Pokémon",
    ]);

    const steeled = eventContent(eventFor("Steeled Resolve: Taken Over"), leakEvents);
    expect(steeled.sections.map((section) => section.title)).toContain("Shadow Pokémon");
  });

  it("marks Pokémon that can be shiny from the item or the shiny section", () => {
    const leak = {
      title: "Shiny test",
      article_url: "https://leekduck.com/events/shiny-test/",
      is_local_time: true,
      start_time: "2026-12-20T10:00:00",
      end_time: "2026-12-20T17:00:00",
      details: {
        spawns: [
          { name: "Pikachu", asset_url: null, shiny_available: true },
          { name: "Farfetch’d", asset_url: null, shiny_available: false },
          { name: "Bulbasaur", asset_url: null, shiny_available: false },
        ],
        // Listed with a straight apostrophe here, as leak-duck sometimes does.
        shiny: [{ name: "Farfetch'd", asset_url: null, shiny_available: true }],
      },
    } as unknown as LeakDuckEvent;

    const [spawns] = eventContent(makeEvent({ link: leak.article_url }), [leak]).sections;

    expect(spawns.pokemon.map((p) => [p.name, p.canBeShiny])).toEqual([
      ["Pikachu", true],
      ["Farfetch’d", true],
      ["Bulbasaur", false],
    ]);
  });

  it("links Pokémon to their Pokédex pages, costumes and forms to their species", () => {
    const content = eventContent(eventFor("10th Anniversary Party"), leakEvents);
    const spawns = content.sections.find((section) => section.key === "spawns")!;
    expect(spawns.pokemon.find((p) => p.name === "Party Hat Bulbasaur")?.href).toBe("/pokemon/bulbasaur");
    expect(spawns.pokemon.find((p) => p.name === "Hisuian Voltorb")?.href).toBe("/pokemon/voltorb");
  });

  it("appends unknown sections that list Pokémon, and skips malformed items", () => {
    const leak = {
      title: "Made up",
      article_url: "https://leekduck.com/events/made-up/",
      is_local_time: true,
      start_time: "2026-12-20T10:00:00",
      end_time: "2026-12-20T17:00:00",
      details: {
        bonuses: ["2× Catch Stardust", "", 7],
        spawns: [{ name: "Pikachu", asset_url: null, shiny_available: true }, null, { name: "" }, "Bulbasaur"],
        "route-encounters": [{ name: "Eevee", asset_url: null, shiny_available: false }],
        notes: "Not a list",
      },
    } as unknown as LeakDuckEvent;

    const content = eventContent(makeEvent({ link: leak.article_url }), [leak]);

    expect(content.bonuses).toEqual(["2× Catch Stardust"]);
    expect(content.sections).toEqual([
      { key: "spawns", title: "Wild encounters", pokemon: [{ name: "Pikachu", image: null, canBeShiny: true, href: "/pokemon/pikachu" }] },
      { key: "route-encounters", title: "Route Encounters", pokemon: [{ name: "Eevee", image: null, canBeShiny: false, href: "/pokemon/eevee" }] },
    ]);
  });

  it("is empty when leak-duck has no page for the event or is down", () => {
    const empty = { description: [], bonuses: [], sections: [], source: null };
    expect(eventContent(makeEvent({ link: "https://leekduck.com/events/not-there/" }), leakEvents)).toEqual(empty);
    expect(eventContent(eventFor("Lunar New Year 2026"), null)).toEqual(empty);
  });
});

describe("metaDescription", () => {
  it("keeps a short first line whole, even with p.m. in it", () => {
    // A real Spotlight Hour description from leak-duck (18 Dec 2026), 140 characters.
    const machop =
      "Machop will appear more frequently in the wild from 6:00 p.m. to 7:00 p.m. local time on January 7. The special bonus is 2× Transfer Candy.";
    expect(metaDescription([machop, "Second line"])).toBe(machop);
  });

  it("cuts a long first line at a word, with an ellipsis", () => {
    // A real event description from leak-duck (18 Dec 2026), 223 characters.
    const winter =
      "Celebrate Winter Holiday with Tangela, Tangrowth, Paldean Wooper, and Clodsire wearing holiday attire! Shiny Rolycoly debuts, Mega Glalie can reach Super Max Level, and an event GO Pass offers rewards and milestone bonuses.";
    const summary = metaDescription([winter])!;
    expect(summary.length).toBeLessThanOrEqual(160);
    expect(summary.endsWith("…")).toBe(true);
    expect(winter.startsWith(summary.slice(0, -1))).toBe(true);
    // It ends on a whole word.
    expect(winter.charAt(summary.length - 1)).toMatch(/[\s,]/);
  });

  it("is null without a description", () => {
    expect(metaDescription([])).toBeNull();
    expect(metaDescription(["   "])).toBeNull();
  });
});
