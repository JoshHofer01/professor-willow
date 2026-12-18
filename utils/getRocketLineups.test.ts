// @vitest-environment node
import { describe, expect, it } from "vitest";
import rocketFixture from "@/test/fixtures/rocketLineups.json";
import { json, mockFetch } from "@/test/mockFetch";
import { RocketLineup } from "@/interfaces/interfaces";
import { ROCKET_URL, encounters, getRocketLineups } from "./getRocketLineups";

const lineups = rocketFixture as RocketLineup[];
const byName = (name: string) => lineups.find((l) => l.name === name)!;

describe("encounters", () => {
  it("finds the catchable Pokémon whichever slot it's in", () => {
    // Giovanni's is in his third slot, the leaders' in their first.
    expect(encounters(byName("Giovanni")).map((p) => p.name)).toEqual(["Zekrom"]);
    expect(encounters(byName("Cliff")).map((p) => p.name)).toEqual(["Cubone"]);
  });

  it("lists every option when a grunt has several", () => {
    expect(encounters(byName("Normal-type Male Grunt")).map((p) => p.name)).toEqual([
      "Teddiursa",
      "Hoothoot",
      "Porygon",
      "Loudred",
      "Stufful",
      "Starly",
    ]);
  });
});

describe("getRocketLineups", () => {
  it("splits the boss and leaders from the grunts", async () => {
    mockFetch({ [ROCKET_URL]: json(rocketFixture) });
    const result = await getRocketLineups();
    expect(result?.leaders.map((l) => l.name)).toEqual(["Giovanni", "Cliff", "Arlo", "Sierra"]);
    expect(result?.grunts.map((l) => l.name)).toEqual(["Normal-type Male Grunt", "Fire-type Female Grunt"]);
  });

  it("links each Pokémon to its Pokédex page", async () => {
    mockFetch({ [ROCKET_URL]: json(rocketFixture) });
    const result = await getRocketLineups();
    const [zekrom] = encounters(result!.leaders.find((l) => l.name === "Giovanni")!);
    const [grimer] = encounters(result!.leaders.find((l) => l.name === "Arlo")!);
    expect(zekrom.href).toBe("/pokemon/zekrom");
    expect(grimer.name).toBe("Alolan Grimer");
    expect(grimer.href).toBe("/pokemon/grimer");
  });

  it("links names only the image identifies, using the feed's image", async () => {
    const pokemon = {
      name: "Holiday Attire Dedenne",
      image: "https://cdn.leekduck.com/assets/img/pokemon_icons_crop/pm702.cWINTER_2024.icon.png",
      types: ["electric", "fairy"],
      isEncounter: true,
      canBeShiny: false,
    };
    mockFetch({
      [ROCKET_URL]: json([
        { name: "Cliff", title: "Team GO Rocket Leader", type: "", firstPokemon: [pokemon], secondPokemon: [], thirdPokemon: [] },
      ]),
    });
    const result = await getRocketLineups();
    expect(result!.leaders[0].firstPokemon[0].href).toBe("/pokemon/dedenne");
  });

  it("fills in missing slots instead of failing", async () => {
    mockFetch({ [ROCKET_URL]: json([{ name: "Arlo", title: "Team GO Rocket Leader", type: "" }]) });
    const result = await getRocketLineups();
    expect(encounters(result!.leaders[0])).toEqual([]);
  });

  it("resolves to null on an outage or a malformed body", async () => {
    mockFetch({ [ROCKET_URL]: json({}, { status: 500 }) });
    expect(await getRocketLineups()).toBeNull();
    mockFetch({ [ROCKET_URL]: json("nope") });
    expect(await getRocketLineups()).toBeNull();
  });
});
