// @vitest-environment node
import { describe, expect, it } from "vitest";
import eggsFixture from "@/test/fixtures/eggs.json";
import { json, mockFetch } from "@/test/mockFetch";
import { EggPokemon } from "@/interfaces/interfaces";
import { EGGS_URL, getEggs, groupEggs } from "./getEggs";

const egg = (name: string, eggType: string, extra: Partial<EggPokemon> = {}): EggPokemon => ({
  name,
  eggType,
  isAdventureSync: false,
  isGiftExchange: false,
  image: `https://example.test/${name}.png`,
  canBeShiny: false,
  combatPower: { min: 1, max: 2 },
  rarity: 3,
  ...extra,
});

describe("groupEggs", () => {
  it("groups by distance, shortest first, numerically", () => {
    const groups = groupEggs([egg("A", "10 km"), egg("B", "2 km"), egg("C", "12 km"), egg("D", "1 km")]);
    expect(groups.map((g) => g.eggType)).toEqual(["1 km", "2 km", "10 km", "12 km"]);
  });

  it("keeps Adventure Sync and gift eggs in their distance's group, in feed order", () => {
    const groups = groupEggs([
      egg("Plain", "5 km"),
      egg("Synced", "5 km", { isAdventureSync: true }),
      egg("Gift", "7 km", { isGiftExchange: true }),
    ]);
    expect(groups).toEqual([
      { eggType: "5 km", eggs: [expect.objectContaining({ name: "Plain" }), expect.objectContaining({ name: "Synced" })] },
      { eggType: "7 km", eggs: [expect.objectContaining({ name: "Gift" })] },
    ]);
  });

  it("puts unknown distances last", () => {
    expect(groupEggs([egg("A", "Route"), egg("B", "5 km")]).map((g) => g.eggType)).toEqual(["5 km", "Route"]);
  });
});

describe("getEggs", () => {
  it("fetches and groups the real feed's distances", async () => {
    mockFetch({ [EGGS_URL]: json(eggsFixture) });
    const groups = await getEggs();
    expect(groups?.map((g) => g.eggType)).toEqual(["1 km", "2 km", "5 km", "7 km", "10 km", "12 km"]);
    expect(groups?.flatMap((g) => g.eggs)).toHaveLength(eggsFixture.length);
  });

  it("links each Pokémon to its Pokédex page, forms to their species", async () => {
    mockFetch({
      [EGGS_URL]: json([egg("Bulbasaur", "1 km"), egg("Galarian Corsola", "7 km"), egg("Missingno", "2 km")]),
    });
    const hrefs = Object.fromEntries((await getEggs())!.flatMap((g) => g.eggs).map((e) => [e.name, e.href]));
    expect(hrefs).toEqual({ Bulbasaur: "/pokemon/bulbasaur", "Galarian Corsola": "/pokemon/corsola", Missingno: null });
  });

  it("links names only the image identifies, using the feed's image", async () => {
    mockFetch({
      [EGGS_URL]: json([
        egg("Spinda 6", "5 km", { image: "https://cdn.leekduck.com/assets/img/pokemon_icons/pokemon_icon_327_00.png" }),
      ]),
    });
    const [group] = (await getEggs())!;
    expect(group.eggs[0].href).toBe("/pokemon/spinda");
  });

  it("resolves to null on an outage or a malformed body", async () => {
    mockFetch({ [EGGS_URL]: new TypeError("fetch failed") });
    expect(await getEggs()).toBeNull();
    mockFetch({ [EGGS_URL]: json({ not: "a list" }) });
    expect(await getEggs()).toBeNull();
  });

  it("skips malformed entries", async () => {
    mockFetch({ [EGGS_URL]: json([egg("Ok", "2 km"), null, { name: "No type" }]) });
    expect((await getEggs())?.flatMap((g) => g.eggs).map((e) => e.name)).toEqual(["Ok"]);
  });
});
