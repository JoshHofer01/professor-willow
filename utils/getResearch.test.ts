// @vitest-environment node
import * as Sentry from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import researchFixture from "@/test/fixtures/research.json";
import { json, mockFetch } from "@/test/mockFetch";
import shinyFixture from "@/test/fixtures/shiny_pokemon.json";
import { EGGS_URL } from "@/utils/getEggs";
import { RELEASED_SHINIES_URL } from "@/utils/getReleasedShinies";
import { RESEARCH_URL, getResearch, rewardCanBeShiny } from "./getResearch";


/** The research feed plus the two feeds that fill in shininess. */
const feeds = (research: Parameters<typeof mockFetch>[0][string]) => ({
  [RESEARCH_URL]: research,
  [RELEASED_SHINIES_URL]: json(shinyFixture),
  [EGGS_URL]: json([]),
});

describe("getResearch", () => {
  it("returns research tasks with their rewards", async () => {
    mockFetch(feeds(json(researchFixture)));

    const result = await getResearch();

    expect(result?.research).toHaveLength(researchFixture.length);
    // Every field from the feed, plus a Pokédex link (and shininess filled in).
    expect(result?.research[0].rewards).toEqual(
      researchFixture[0].rewards.map((reward) => ({
        ...reward,
        canBeShiny: expect.any(Boolean),
        href: expect.any(String),
      })),
    );
  });

  it("strips the <span> markup ScrapedDuck wraps task text in", async () => {
    mockFetch(feeds(json(researchFixture)));

    const result = await getResearch();

    expect(result?.research.map((t) => t.text)).toEqual(
      researchFixture.map((t) => t.text.replace(/<\/?span>/g, "")),
    );
    expect(result?.research.some((t) => t.text.includes("<"))).toBe(false);
  });

  it("links each reward to its Pokédex page, costumes to their species", async () => {
    mockFetch(feeds(json(researchFixture)));
    const result = await getResearch();
    const hrefs = result!.research.flatMap((task) => task.rewards.map((r) => [r.name, r.href]));
    expect(hrefs).toContainEqual(["Zubat wearing a top hat", "/pokemon/zubat"]);
    expect(hrefs).toContainEqual(["Lapras", "/pokemon/lapras"]);
  });

  it("links rewards only the image identifies, using the feed's image", async () => {
    const reward = {
      name: "Spinda 6",
      image: "https://cdn.leekduck.com/assets/img/pokemon_icons/pokemon_icon_327_00.png",
      canBeShiny: false,
      combatPower: { min: 1, max: 2 },
    };
    mockFetch(feeds(json([{ text: "Catch 5 Pokémon", type: "catch", rewards: [reward] }])));
    const result = await getResearch();
    expect(result!.research[0].rewards[0].href).toBe("/pokemon/spinda");
  });

  it("returns null and reports a non-OK response", async () => {
    mockFetch(feeds(new Response("nope", { status: 500 })));
    await expect(getResearch()).resolves.toBeNull();
    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
  });

  it("returns null (not undefined) and reports a network failure", async () => {
    mockFetch(feeds(new TypeError("fetch failed")));
    await expect(getResearch()).resolves.toBeNull();
    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
  });

  it("fills in shininess the feed leaves out, from released shinies", async () => {
    mockFetch(feeds(json(researchFixture)));
    const result = await getResearch();
    const shiny = Object.fromEntries(result!.research.flatMap((t) => t.rewards.map((r) => [r.name, r.canBeShiny])));
    // Every reward in the fixture is marked never shiny, like the live feed.
    expect(researchFixture.flatMap((t) => t.rewards).every((r) => !r.canBeShiny)).toBe(true);
    expect(shiny).toMatchObject({ Lapras: true, Misdreavus: true, Vaporeon: true, Duskull: false });
    // A costume's shiny is released separately, so it isn't assumed.
    expect(shiny["Zubat wearing a top hat"]).toBe(false);
  });

  it("still returns research when the released-shiny list is down", async () => {
    mockFetch({ ...feeds(json(researchFixture)), [RELEASED_SHINIES_URL]: new TypeError("fetch failed") });
    const result = await getResearch();
    expect(result?.research).toHaveLength(researchFixture.length);
    expect(result!.research.flatMap((t) => t.rewards).every((r) => !r.canBeShiny)).toBe(true);
  });
});

describe("rewardCanBeShiny", () => {
  const reward = (name: string, canBeShiny = false) => ({
    name,
    image: "x.png",
    canBeShiny,
    combatPower: { min: 1, max: 2 },
  });
  // Vulpix (37) has its Alolan shiny out; Ponyta (77) only its regular one.
  const released = { species: new Set([37, 77, 131]), alolan: new Set([37]) };
  const none = { species: new Set<number>(), alolan: new Set<number>() };

  it("trusts the feed when it says shiny", () => {
    expect(rewardCanBeShiny(reward("Duskull", true), none, new Set())).toBe(true);
  });

  it("says shiny for released species, and Alolan forms whose own shiny is out", () => {
    expect(rewardCanBeShiny(reward("Lapras"), released, new Set())).toBe(true);
    expect(rewardCanBeShiny(reward("Alolan Vulpix"), released, new Set())).toBe(true);
  });

  it("doesn't assume a form is shiny just because its species is", () => {
    // Ponyta's shiny is out, but not tracked for Galarian Ponyta.
    expect(rewardCanBeShiny(reward("Galarian Ponyta"), released, new Set())).toBe(false);
    expect(rewardCanBeShiny(reward("Alolan Raichu"), { species: new Set([26]), alolan: new Set() }, new Set())).toBe(false);
    expect(rewardCanBeShiny(reward("Unown (F)"), { species: new Set([201]), alolan: new Set() }, new Set())).toBe(false);
  });

  it("says shiny for Pokémon that can hatch shiny right now", () => {
    expect(rewardCanBeShiny(reward("Scorbunny"), released, new Set(["Scorbunny"]))).toBe(true);
  });

  it("doesn't assume costumes or unreleased species are shiny", () => {
    expect(rewardCanBeShiny(reward("Vulpix wearing a party hat"), released, new Set())).toBe(false);
    expect(rewardCanBeShiny(reward("Duskull"), released, new Set())).toBe(false);
    expect(rewardCanBeShiny(reward("Missingno"), released, new Set())).toBe(false);
  });
});
