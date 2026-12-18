// @vitest-environment node
import { describe, expect, it } from "vitest";
import shinyFixture from "@/test/fixtures/shiny_pokemon.json";
import { json, mockFetch } from "@/test/mockFetch";
import { RELEASED_SHINIES_URL, fetchReleasedShinies, getReleasedShinies } from "./getReleasedShinies";

describe("fetchReleasedShinies", () => {
  it("collects released species and Alolan shinies by dex number", async () => {
    mockFetch({
      [RELEASED_SHINIES_URL]: json({
        "6": { id: 6, name: "Charizard", alolan_shiny: false },
        "19": { id: 19, name: "Rattata", alolan_shiny: true },
      }),
    });

    const result = await fetchReleasedShinies();

    expect([...result!.species]).toEqual([6, 19]);
    expect([...result!.alolan]).toEqual([19]);
  });

  it("reads the real feed's shape", async () => {
    mockFetch({ [RELEASED_SHINIES_URL]: json(shinyFixture) });
    const result = await fetchReleasedShinies();
    expect(result!.species.size).toBeGreaterThan(0);
  });

  it("skips entries without a valid dex number", async () => {
    mockFetch({
      [RELEASED_SHINIES_URL]: json({ a: { id: "x" }, b: { id: 0 }, c: null, d: { id: 25 } }),
    });
    const result = await fetchReleasedShinies();
    expect([...result!.species]).toEqual([25]);
  });

  it.each([
    ["a network failure", () => new TypeError("fetch failed")],
    ["a 500", () => new Response("Server error", { status: 500 })],
    ["a list instead of an object", () => json([{ id: 6 }])],
  ])("resolves to null on %s, so an outage never reads as 'not released'", async (_, response) => {
    mockFetch({ [RELEASED_SHINIES_URL]: response });
    await expect(fetchReleasedShinies()).resolves.toBeNull();
  });
});

describe("getReleasedShinies", () => {
  it("returns the released shinies when the feed is up", async () => {
    mockFetch({ [RELEASED_SHINIES_URL]: json({ "6": { id: 6 } }) });
    const result = await getReleasedShinies();
    expect(result.species.has(6)).toBe(true);
  });

  it("resolves to empty sets during an outage", async () => {
    mockFetch({ [RELEASED_SHINIES_URL]: new TypeError("fetch failed") });
    const result = await getReleasedShinies();
    expect(result.species.size).toBe(0);
    expect(result.alolan.size).toBe(0);
  });
});
