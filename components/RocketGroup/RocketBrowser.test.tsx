import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import rocketFixture from "@/test/fixtures/rocketLineups.json";
import { RocketLineup } from "@/interfaces/interfaces";
import { RocketBrowser, lineupMatches, pokemonMatches } from "./RocketBrowser";

const all = rocketFixture as RocketLineup[];
const lineups = {
  leaders: all.filter((l) => !/grunt/i.test(l.title)),
  grunts: all.filter((l) => /grunt/i.test(l.title)),
};
const byName = (name: string) => all.find((l) => l.name === name)!;
/** A line-up with one Pokémon per slot, for cases the fixture doesn't have. */
const grunt = (name: string, type: string, pokemon: [name: string, types: string[]][]): RocketLineup => {
  const [first, second, third] = pokemon.map(([pokemonName, types]) => ({
    name: pokemonName,
    image: `https://example.com/${pokemonName}.png`,
    types,
    isEncounter: false,
    canBeShiny: false,
  }));
  return {
    name,
    title: "Team GO Rocket Grunt",
    type,
    firstPokemon: [first],
    secondPokemon: [second],
    thirdPokemon: [third],
  };
};
// As in the live feed: an Ice grunt whose Seel is only a Water type...
const iceGrunt = grunt("Ice-type Female Grunt", "ice", [
  ["Seel", ["water"]],
  ["Froslass", ["ice", "ghost"]],
  ["Glalie", ["ice"]],
]);
// ...and a grunt with no type of their own.
const untypedGrunt = grunt("Male Grunt", "", [
  ["Charmander", ["fire"]],
  ["Wartortle", ["water"]],
  ["Glalie", ["ice"]],
]);
const moreLineups = { ...lineups, grunts: [...lineups.grunts, iceGrunt, untypedGrunt] };
const moreTotal = all.length + 2;

async function chooseType(user: ReturnType<typeof userEvent.setup>, type: string) {
  await user.click(screen.getByRole("combobox", { name: /^Filter by type/ }));
  await user.click(await screen.findByRole("option", { name: type }));
}
const shownNames = () => screen.queryAllByRole("heading", { level: 3 }).map((h) => h.textContent);

describe("pokemonMatches", () => {
  const zekrom = byName("Giovanni").thirdPokemon[0];

  it("matches by part of the name, ignoring case and outer spaces", () => {
    expect(pokemonMatches(zekrom, "ZEK")).toBe(true);
    expect(pokemonMatches(zekrom, " krom ")).toBe(true);
    expect(pokemonMatches(zekrom, "reshiram")).toBe(false);
  });

  it("doesn't match by type", () => {
    expect(zekrom.types).toContain("dragon");
    expect(pokemonMatches(zekrom, "dragon")).toBe(false);
  });
});

describe("lineupMatches", () => {
  it("finds line-ups by a Pokémon in any slot", () => {
    expect(lineupMatches(byName("Giovanni"), "zekrom", "")).toBe(true);
    expect(lineupMatches(byName("Cliff"), "zekrom", "")).toBe(false);
  });

  it("finds line-ups by the member's name", () => {
    expect(lineupMatches(byName("Cliff"), "cliff", "")).toBe(true);
  });

  it("matches a type by the grunt's own type, ignoring case", () => {
    expect(lineupMatches(byName("Fire-type Female Grunt"), "", "Fire")).toBe(true);
    expect(lineupMatches(byName("Fire-type Female Grunt"), "", "Fairy")).toBe(false);
  });

  it("doesn't match a type that only the Pokémon have", () => {
    // Seel is a Water type, but an Ice grunt uses it.
    expect(lineupMatches(iceGrunt, "", "Water")).toBe(false);
    // Giovanni's Zekrom is Dragon/Electric, and Giovanni has no type.
    expect(lineupMatches(byName("Giovanni"), "", "Electric")).toBe(false);
    expect(lineupMatches(untypedGrunt, "", "Fire")).toBe(false);
  });

  it("needs both the search and the grunt's type to match", () => {
    expect(lineupMatches(iceGrunt, "seel", "Ice")).toBe(true);
    expect(lineupMatches(iceGrunt, "seel", "Water")).toBe(false);
    expect(lineupMatches(iceGrunt, "zekrom", "Ice")).toBe(false);
    expect(lineupMatches(iceGrunt, "female grunt", "Ice")).toBe(true);
    expect(lineupMatches(iceGrunt, "female grunt", "Fire")).toBe(false);
  });
});

describe("RocketBrowser", () => {
  it("shows every line-up to start with", () => {
    render(<RocketBrowser lineups={lineups} />);
    expect(shownNames()).toHaveLength(all.length);
    expect(screen.getByText(`${all.length} line-ups`)).toBeInTheDocument();
  });

  it("narrows the line-ups as you search for a Pokémon, fading the rest of each line-up", async () => {
    const user = userEvent.setup();
    const { container } = render(<RocketBrowser lineups={lineups} />);
    await user.type(screen.getByRole("searchbox", { name: "Search Pokémon or members" }), "zekrom");

    expect(shownNames()).toEqual(["Giovanni"]);
    expect(screen.getByText(`1 of ${all.length} line-ups`)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Grunts" })).not.toBeInTheDocument();
    const zekromTile = within(container).getByText("Zekrom").closest("li")!;
    const persianTile = within(container).getByText("Persian").closest("li")!;
    expect(zekromTile).not.toHaveAttribute("data-dimmed");
    expect(persianTile).toHaveAttribute("data-dimmed");
  });

  it("shows only the grunts of the chosen type, with nothing faded", async () => {
    const user = userEvent.setup();
    const { container } = render(<RocketBrowser lineups={moreLineups} />);
    await chooseType(user, "Ice");

    // Not the untyped grunt, who also has an Ice type.
    expect(shownNames()).toEqual(["Ice-type Female Grunt"]);
    expect(screen.getByText(`1 of ${moreTotal} line-ups`)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Giovanni & Leaders" })).not.toBeInTheDocument();
    expect(container.querySelector("[data-dimmed]")).toBeNull();
  });

  it("fades by the search only when a type is chosen too", async () => {
    const user = userEvent.setup();
    const { container } = render(<RocketBrowser lineups={moreLineups} />);
    await chooseType(user, "Ice");
    await user.type(screen.getByRole("searchbox", { name: "Search Pokémon or members" }), "seel");

    expect(shownNames()).toEqual(["Ice-type Female Grunt"]);
    const faded = Array.from(container.querySelectorAll("[data-dimmed]"), (tile) => tile.textContent);
    expect(faded).toEqual(["Froslass", "Glalie"]);
  });

  it("shows every line-up again when the type is cleared", async () => {
    const user = userEvent.setup();
    render(<RocketBrowser lineups={moreLineups} />);
    await chooseType(user, "Fire");
    expect(shownNames()).toEqual(["Fire-type Female Grunt"]);

    await chooseType(user, "Fire"); // Choosing it again clears it.
    expect(shownNames()).toHaveLength(moreTotal);
    expect(screen.getByText(`${moreTotal} line-ups`)).toBeInTheDocument();
  });

  it("doesn't fade anything when the search matched the member", async () => {
    const user = userEvent.setup();
    const { container } = render(<RocketBrowser lineups={lineups} />);
    await user.type(screen.getByRole("searchbox", { name: "Search Pokémon or members" }), "cliff");
    expect(shownNames()).toEqual(["Cliff"]);
    expect(container.querySelector("[data-dimmed]")).toBeNull();
  });

  it("says so when nothing matches", async () => {
    const user = userEvent.setup();
    render(<RocketBrowser lineups={lineups} />);
    await user.type(screen.getByRole("searchbox", { name: "Search Pokémon or members" }), "mewtwo");
    expect(shownNames()).toEqual([]);
    expect(screen.getByText("No line-ups match your search")).toBeInTheDocument();
  });
});
