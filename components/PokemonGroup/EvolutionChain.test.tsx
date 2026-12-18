import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { evolutionFamily } from "@/utils/evolutions";
import { EvolutionChain, evolutionRequirements } from "./EvolutionChain";

// These use the real data/evolutionIndex.json.
const renderFamily = (id: string) => render(<EvolutionChain stages={evolutionFamily(id)} currentId={id} />);
const stage = (n: number) => screen.getByRole("list", { name: `Stage ${n}` });

describe("EvolutionChain", () => {
  it("shows Charizard's family with each evolution's candy", () => {
    renderFamily("CHARIZARD");

    expect(screen.getByRole("region", { name: "Evolutions" })).toBeInTheDocument();
    expect(within(stage(1)).getByRole("link", { name: "Charmander" })).toHaveAttribute("href", "/pokemon/charmander");
    expect(within(stage(2)).getByRole("link", { name: "Charmeleon" })).toHaveAttribute("href", "/pokemon/charmeleon");
    expect(within(stage(2)).getByText("25 candy")).toBeInTheDocument();
    expect(within(stage(3)).getByText("100 candy")).toBeInTheDocument();
  });

  it("marks the current Pokémon and doesn't link to it", () => {
    renderFamily("CHARIZARD");
    const current = within(stage(3)).getByRole("listitem");
    expect(current).toHaveAttribute("aria-current", "page");
    expect(within(current).getByText("This Pokémon")).toBeInTheDocument();
    expect(within(current).queryByRole("link")).not.toBeInTheDocument();
  });

  it("shows what the next Pokémon evolves into from the first stage's page", () => {
    renderFamily("BULBASAUR");
    expect(within(stage(2)).getByRole("link", { name: "Ivysaur" })).toBeInTheDocument();
    expect(within(stage(2)).getByText("25 candy")).toBeInTheDocument();
  });

  it("shows every branch, with items and quests", () => {
    renderFamily("EEVEE");
    expect(within(stage(2)).getAllByRole("listitem")).toHaveLength(8);
    expect(within(stage(2)).getAllByText(/Walk 10 km with your buddy/)).toHaveLength(2);

    renderFamily("POLITOED");
    expect(screen.getByText("100 candy · King's Rock")).toBeInTheDocument();
  });

  it("says which form a regional evolution needs", () => {
    renderFamily("PERRSERKER");
    expect(screen.getByText("From Galarian Meowth · 50 candy")).toBeInTheDocument();
  });

  it("says which branch each Pokémon comes from when a stage has several", () => {
    renderFamily("DUSTOX");
    expect(within(stage(3)).getByText(/From Cascoon/)).toBeInTheDocument();
    expect(within(stage(3)).getByText(/From Silcoon/)).toBeInTheDocument();
  });

  it("notes conditions the data doesn't list", () => {
    renderFamily("LEAFEON");
    expect(screen.getByText(/also need a lure, time of day/)).toBeInTheDocument();
  });

  it("renders nothing for a Pokémon outside any family", () => {
    const { container } = renderFamily("MEWTWO");
    expect(container).toBeEmptyDOMElement();
  });
});

describe("evolutionRequirements", () => {
  it("lists form, candy, item and quest in that order", () => {
    expect(
      evolutionRequirements({ id: "X", candies: 50, item: "Sinnoh Stone", quest: "Walk 7 km", fromForm: "Hisuian Sneasel" }),
    ).toEqual(["From Hisuian Sneasel", "50 candy", "Sinnoh Stone", "Walk 7 km"]);
  });

  it("names the parent only when asked and when no form is required", () => {
    const edge = { id: "DUSTOX", candies: 50, item: null, quest: null, fromForm: null };
    expect(evolutionRequirements(edge, "Cascoon")).toEqual(["From Cascoon", "50 candy"]);
    expect(evolutionRequirements(edge)).toEqual(["50 candy"]);
  });
});
