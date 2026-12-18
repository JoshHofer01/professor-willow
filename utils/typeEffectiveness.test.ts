// @vitest-environment node
import { describe, expect, it } from "vitest";
import liveRaids from "@/test/fixtures/live/raidboss.json";
import { TYPES, defensiveProfile, formatMultiplier, multiplierAgainst } from "./typeEffectiveness";

type Boss = { id: string; form: string; types: string[]; counter: Record<string, number> };
const bosses = Object.values(liveRaids.currentList as unknown as Record<string, Boss[]>).flat();

describe("defensiveProfile", () => {
  // The raid feed (live copy, 18 Dec 2026) lists each boss's weaknesses as
  // `counter`, worked out independently of our chart: they must agree exactly.
  it.each(bosses.map((boss) => [`${boss.form} (${boss.types.join("/")})`, boss] as const))(
    "agrees with the API's weaknesses for %s",
    (_, boss) => {
      const weak = Object.fromEntries(defensiveProfile(boss.types).weak.map((t) => [t.type, t.multiplier]));
      expect(weak).toEqual(boss.counter);
    },
  );

  it("lists Charizard's weaknesses and resistances, strongest first", () => {
    const { weak, resists } = defensiveProfile(["Fire", "Flying"]);
    expect(weak).toEqual([
      { type: "Rock", multiplier: 2.56 },
      { type: "Water", multiplier: 1.6 },
      { type: "Electric", multiplier: 1.6 },
    ]);
    expect(resists).toEqual([
      { type: "Grass", multiplier: 0.390625 },
      { type: "Bug", multiplier: 0.390625 },
      { type: "Fire", multiplier: 0.625 },
      { type: "Fighting", multiplier: 0.625 },
      { type: "Ground", multiplier: 0.625 },
      { type: "Steel", multiplier: 0.625 },
      { type: "Fairy", multiplier: 0.625 },
    ]);
  });

  it("ignores unknown types", () => {
    expect(defensiveProfile(["Fire", "Shadow"])).toEqual(defensiveProfile(["Fire"]));
    expect(defensiveProfile(["Shadow"])).toEqual({ weak: [], resists: [] });
  });
});

describe("multiplierAgainst", () => {
  it.each([
    // A resistance and an immunity stack to 0.244.
    ["Dragon", ["Steel", "Fairy"], 0.244140625],
    // An immunity cancels a weakness down to 0.625.
    ["Poison", ["Steel", "Fairy"], 0.625],
    // Two resistances.
    ["Bug", ["Steel", "Fairy"], 0.390625],
    // GO has no true immunity.
    ["Normal", ["Ghost"], 0.390625],
    // Two weaknesses, exactly 2.56 (1.6 × 1.6 in floating point is 2.5600000000000005).
    ["Rock", ["Fire", "Flying"], 2.56],
    ["Ice", ["Fire", "Flying"], 1],
  ] as const)("%s against %j is ×%d", (attack, defenders, expected) => {
    expect(multiplierAgainst(attack, [...defenders])).toBe(expected);
  });

  it("is neutral for every type against an unknown type", () => {
    for (const type of TYPES) expect(multiplierAgainst(type, ["Shadow"])).toBe(1);
  });
});

describe("formatMultiplier", () => {
  it.each([
    [2.56, "2.56"],
    [1.6, "1.6"],
    [0.625, "0.625"],
    [0.390625, "0.39"],
    [0.244140625, "0.244"],
  ])("writes %d as %s", (multiplier, label) => {
    expect(formatMultiplier(multiplier)).toBe(label);
  });
});
