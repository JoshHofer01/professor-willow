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
const shownNames = () => screen.queryAllByRole("heading", { level: 3 }).map((h) => h.textContent);

describe("pokemonMatches", () => {
  const zekrom = byName("Giovanni").thirdPokemon[0];

  it("matches by name and type, ignoring case", () => {
    expect(pokemonMatches(zekrom, "ZEK", "")).toBe(true);
    expect(pokemonMatches(zekrom, "", "Dragon")).toBe(true);
    expect(pokemonMatches(zekrom, "zek", "Fire")).toBe(false);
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

  it("needs one Pokémon to match both the search and the type", () => {
    // Giovanni has Zekrom (Dragon/Electric) and Kangaskhan (Normal), but no Normal Zekrom.
    expect(lineupMatches(byName("Giovanni"), "zekrom", "Normal")).toBe(false);
    expect(lineupMatches(byName("Giovanni"), "zekrom", "Electric")).toBe(true);
  });

  it("matches a type by the grunt's type or any Pokémon's type", () => {
    expect(lineupMatches(byName("Fire-type Female Grunt"), "", "Fire")).toBe(true);
    // Giovanni's Zekrom is Dragon/Electric.
    expect(lineupMatches(byName("Giovanni"), "", "Electric")).toBe(true);
    expect(lineupMatches(byName("Fire-type Female Grunt"), "", "Fairy")).toBe(false);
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

  it("filters by type from the type picker", async () => {
    const user = userEvent.setup();
    render(<RocketBrowser lineups={lineups} />);
    await user.click(screen.getByRole("combobox", { name: "Filter by type" }));
    await user.click(await screen.findByRole("option", { name: "Fire" }));

    expect(shownNames()).toContain("Fire-type Female Grunt");
    expect(shownNames()).not.toContain("Normal-type Male Grunt");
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
