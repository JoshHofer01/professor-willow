import { describe, expect, it } from "vitest";
import { Research } from "@/interfaces/interfaces";
import { filterResearch } from "./ResearchBrowser";

const reward = (name: string) => ({ name, image: "x.png", canBeShiny: false, combatPower: { min: 1, max: 2 } });
const tasks: Research[] = [
  { text: "Catch 5 Pokémon", type: "catch", rewards: [reward("Vulpix"), reward("Alolan Vulpix")] },
  { text: "Make 3 Great Throws", type: "throw", rewards: [reward("Lapras")] },
];

describe("filterResearch", () => {
  it("returns every task for an empty or blank query", () => {
    expect(filterResearch(tasks, "")).toBe(tasks);
    expect(filterResearch(tasks, "   ")).toBe(tasks);
  });

  it("matches task text and reward names, ignoring case and outer spaces", () => {
    expect(filterResearch(tasks, " GREAT ").map((t) => t.text)).toEqual(["Make 3 Great Throws"]);
    expect(filterResearch(tasks, "vulpix").map((t) => t.text)).toEqual(["Catch 5 Pokémon"]);
    expect(filterResearch(tasks, "alolan").map((t) => t.text)).toEqual(["Catch 5 Pokémon"]);
  });

  it("matches nothing for an unknown query", () => {
    expect(filterResearch(tasks, "mewtwo")).toEqual([]);
  });
});
