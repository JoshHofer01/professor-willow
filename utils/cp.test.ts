// @vitest-environment node
import { describe, expect, it } from "vitest";
import charizard from "@/test/fixtures/pokemon-charizard.json";
import { cpAt, cpRows } from "./cp";

// Every raid boss on 18 Dec 2026 (test/fixtures/live/raidboss.json), with
// base stats from pokemon-go-api (regional forms use their own stats). The
// API's cpRange is [10/10/10, 15/15/15] at level 20, and cpRangeBoost the
// same at level 25, so our formula has to reproduce all four numbers.
const RAID_BOSSES: [string, { attack: number; defense: number; stamina: number }, number[], number[]][] = [
  ["Skarmory", { attack: 148, defense: 226, stamina: 163 }, [1139, 1204], [1424, 1506]],
  ["Ho-Oh", { attack: 239, defense: 244, stamina: 214 }, [2119, 2207], [2649, 2759]],
  ["Alolan Golem", { attack: 211, defense: 198, stamina: 190 }, [1608, 1685], [2010, 2106]],
  ["Magneton", { attack: 223, defense: 169, stamina: 137 }, [1348, 1420], [1686, 1775]],
  ["Alolan Marowak", { attack: 144, defense: 186, stamina: 155 }, [988, 1048], [1235, 1311]],
  ["Hisuian Growlithe", { attack: 142, defense: 92, stamina: 155 }, [703, 755], [879, 944]],
  ["Bronzor", { attack: 43, defense: 154, stamina: 149 }, [305, 344], [381, 430]],
  ["Helioptile", { attack: 115, defense: 78, stamina: 127 }, [489, 533], [612, 666]],
  ["Dedenne", { attack: 164, defense: 134, stamina: 167 }, [991, 1051], [1239, 1315]],
  ["Dialga", { attack: 275, defense: 211, stamina: 205 }, [2217, 2307], [2771, 2884]],
  ["Onix", { attack: 85, defense: 232, stamina: 111 }, [580, 629], [725, 787]],
  ["Lapras", { attack: 165, defense: 174, stamina: 277 }, [1435, 1509], [1794, 1886]],
  ["Stantler", { attack: 192, defense: 131, stamina: 177 }, [1170, 1236], [1463, 1546]],
  ["Dratini", { attack: 119, defense: 91, stamina: 121 }, [529, 574], [661, 717]],
  ["Cacnea", { attack: 156, defense: 74, stamina: 137 }, [658, 709], [822, 887]],
  ["Inkay", { attack: 98, defense: 95, stamina: 142 }, [486, 529], [608, 662]],
];

describe("cpAt", () => {
  it.each(RAID_BOSSES)("reproduces the API's raid CP ranges for %s", (_, stats, range, boosted) => {
    expect([cpAt(stats, 20, 10), cpAt(stats, 20)]).toEqual(range);
    expect([cpAt(stats, 25, 10), cpAt(stats, 25)]).toEqual(boosted);
  });

  it("matches well-known hundo CPs at higher levels", () => {
    const mewtwo = { attack: 300, defense: 182, stamina: 214 };
    expect(cpAt(mewtwo, 20)).toBe(2387);
    expect(cpAt(mewtwo, 40)).toBe(4178);
    expect(cpAt(charizard.stats, 40)).toBe(2889);
    expect(cpAt(charizard.stats, 50)).toBe(3266);
  });

  it("never goes below 10", () => {
    expect(cpAt({ attack: 1, defense: 1, stamina: 1 }, 15, 0)).toBe(10);
  });
});

describe("cpRows", () => {
  it("gives Charizard's table: ranges where there's an IV floor, a single CP elsewhere", () => {
    expect(cpRows(charizard.stats)).toEqual([
      { level: 15, label: "Research rewards", min: 1181, max: 1238 },
      { level: 20, label: "Raids & eggs", min: 1574, max: 1651 },
      { level: 25, label: "Weather-boosted raids", min: 1968, max: 2064 },
      { level: 30, label: "Max wild", min: null, max: 2476 },
      { level: 35, label: "Max wild (weather boosted)", min: null, max: 2683 },
      { level: 40, label: "Level 40", min: null, max: 2889 },
      { level: 50, label: "Level 50", min: null, max: 3266 },
      { level: 51, label: "Best Buddy", min: null, max: 3305 },
    ]);
  });
});
