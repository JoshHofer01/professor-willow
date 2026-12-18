import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { dexNeighbours, pokedex } from "@/utils/pokedex";
import { DexNavigation } from "./DexNavigation";

const renderAt = (dexNr: number) => render(<DexNavigation {...dexNeighbours(dexNr)} label="Pokédex navigation" />);

describe("DexNavigation", () => {
  it("is a labelled navigation landmark", () => {
    renderAt(6);
    expect(screen.getByRole("navigation", { name: "Pokédex navigation" })).toBeInTheDocument();
  });

  it("links to the previous and next Pokémon with absolute URLs and rel", () => {
    renderAt(6);
    const previous = screen.getByRole("link", { name: "Previous Pokémon: #5 Charmeleon" });
    const next = screen.getByRole("link", { name: "Next Pokémon: #7 Squirtle" });
    expect(previous).toHaveAttribute("href", "/pokemon/charmeleon");
    expect(previous).toHaveAttribute("rel", "prev");
    expect(next).toHaveAttribute("href", "/pokemon/squirtle");
    expect(next).toHaveAttribute("rel", "next");
  });

  it("shows each neighbour's number and name", () => {
    renderAt(6);
    const next = screen.getByRole("link", { name: /Next/ });
    expect(within(next).getByText("#7")).toBeInTheDocument();
    expect(within(next).getByText("Squirtle")).toBeInTheDocument();
  });

  it("only links forward from #1", () => {
    renderAt(1);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Next Pokémon: #2 Ivysaur" })).toHaveAttribute("href", "/pokemon/ivysaur");
  });

  it("only links back from the last Pokémon", () => {
    const last = pokedex[pokedex.length - 1];
    renderAt(last.dexNr);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: /^Previous Pokémon/ })).toBeInTheDocument();
  });

  it("skips gaps in the dex: #901 → #903 and back", () => {
    renderAt(901);
    expect(screen.getByRole("link", { name: /^Next/ })).toHaveAttribute("href", "/pokemon/sneasler");
    renderAt(903);
    expect(screen.getAllByRole("link", { name: /^Previous/ })[1]).toHaveAttribute("href", "/pokemon/ursaluna");
  });

  it("never calls a neighbour an evolution: the evolution chain does that", () => {
    // Ivysaur is both Bulbasaur's next Pokémon and its evolution.
    renderAt(1);
    expect(screen.queryByText(/evolves/i)).not.toBeInTheDocument();
  });

  it("renders nothing with no neighbours", () => {
    const { container } = render(<DexNavigation previous={null} next={null} label="x" />);
    expect(container).toBeEmptyDOMElement();
  });
});
