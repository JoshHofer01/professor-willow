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
