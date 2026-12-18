import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import charizardRecord from "@/test/fixtures/pokemon-charizard.json";
import { makePokemon } from "@/test/fixtures/pokemon";
import type { PokemonData } from "@/interfaces/interfaces";
import { MegaGigantamaxForms, megaForms } from "./MegaGigantamaxForms";

// The live pokemon-go-api record (18 Dec 2026): Mega X, Mega Y and Gigantamax.
const charizard = charizardRecord as unknown as PokemonData;

const card = (name: string) => screen.getByRole("article", { name });

describe("MegaGigantamaxForms", () => {
  it("shows a card for each Mega and the Gigantamax form", () => {
    render(<MegaGigantamaxForms pokemon={charizard} gigantamaxInMaxBattles={false} />);

    const section = screen.getByRole("region", { name: "Mega & Gigantamax forms" });
    expect(within(section).getAllByRole("article").map((a) => a.getAttribute("aria-label"))).toEqual([
      "Mega Charizard X",
      "Mega Charizard Y",
      "Gigantamax Charizard",
    ]);
  });

  it("shows every form regular and shiny", () => {
    render(<MegaGigantamaxForms pokemon={charizard} gigantamaxInMaxBattles={false} />);
    for (const name of ["Mega Charizard X", "Mega Charizard Y", "Gigantamax Charizard"]) {
      expect(within(card(name)).getByRole("img", { name })).toBeInTheDocument();
      expect(within(card(name)).getByRole("img", { name: `Shiny ${name}` })).toBeInTheDocument();
    }
  });

  it("gives each Mega its types, stats, Mega Energy and hundo CPs while Mega Evolved", () => {
    render(<MegaGigantamaxForms pokemon={charizard} gigantamaxInMaxBattles={false} />);
    const megaX = card("Mega Charizard X");

    expect(within(megaX).getByText("Fire")).toBeInTheDocument();
    expect(within(megaX).getByText("Dragon")).toBeInTheDocument();
    expect(within(megaX).getByText("Attack 273 · Defense 213 · HP 186")).toBeInTheDocument();
    expect(within(megaX).getByText("200")).toBeInTheDocument();
    // 273/213/186 at 15/15/15: 3850 at level 40 and 4353 at level 50.
    expect(within(megaX).getByText(/3850 \(L40\) · 4353 \(L50\)/)).toBeInTheDocument();
    expect(within(card("Mega Charizard Y")).getByText(/4455 \(L40\) · 5037 \(L50\)/)).toBeInTheDocument();
  });

  it("only lists weaknesses for a Mega whose typing differs from the base form", () => {
    render(<MegaGigantamaxForms pokemon={charizard} gigantamaxInMaxBattles={false} />);

    // Mega Charizard X is Fire/Dragon.
    const megaX = card("Mega Charizard X");
    expect(within(megaX).getByText("Different weaknesses from Charizard")).toBeInTheDocument();
    const weak = within(megaX).getByRole("list", { name: "Takes more damage from" });
    expect(within(weak).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Ground ×1.6",
      "Rock ×1.6",
      "Dragon ×1.6",
    ]);

    // Mega Charizard Y is Fire/Flying, like Charizard.
    const megaY = card("Mega Charizard Y");
    expect(within(megaY).getByText("Same weaknesses as Charizard.")).toBeInTheDocument();
    expect(within(megaY).queryByRole("list")).not.toBeInTheDocument();
  });

  it("says whether the Gigantamax form is in Max Battles and links there", () => {
    render(<MegaGigantamaxForms pokemon={charizard} gigantamaxInMaxBattles={true} />);
    const gmax = card("Gigantamax Charizard");
    expect(within(gmax).getByText("In Max Battles right now.")).toBeInTheDocument();
    expect(within(gmax).getByRole("link", { name: "Battle it in Max Battles" })).toHaveAttribute("href", "/battles");
  });

  it("doesn't guess when the Max Battle feed is down", () => {
    render(<MegaGigantamaxForms pokemon={charizard} gigantamaxInMaxBattles={null} />);
    expect(within(card("Gigantamax Charizard")).queryByText(/Max Battles right now/)).not.toBeInTheDocument();
  });

  it("still shows a Mega whose art the API hasn't got, without images", () => {
    const megas = { ...(charizard.megaEvolutions as Record<string, unknown>) };
    megas.CHARIZARD_MEGA_X = { ...(megas.CHARIZARD_MEGA_X as object), assets: null };
    render(<MegaGigantamaxForms pokemon={{ ...charizard, megaEvolutions: megas } as PokemonData} gigantamaxInMaxBattles={null} />);

    const megaX = card("Mega Charizard X");
    expect(within(megaX).queryByRole("img")).not.toBeInTheDocument();
    expect(within(megaX).getByText("Attack 273 · Defense 213 · HP 186")).toBeInTheDocument();
  });

  it("renders nothing for a Pokémon with neither", () => {
    // Bulbasaur's record has megaEvolutions {} and no Gigantamax.
    const { container } = render(<MegaGigantamaxForms pokemon={makePokemon()} gigantamaxInMaxBattles={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows no Gigantamax card without Gigantamax art", () => {
    const noArt = { ...charizard, assetForms: charizard.assetForms.filter((asset) => asset.form !== "GIGANTAMAX") };
    render(<MegaGigantamaxForms pokemon={noArt} gigantamaxInMaxBattles={true} />);
    expect(screen.queryByRole("article", { name: "Gigantamax Charizard" })).not.toBeInTheDocument();
  });

  it("shows no Gigantamax card when the API says the Pokémon has none", () => {
    render(<MegaGigantamaxForms pokemon={{ ...charizard, hasGigantamaxEvolution: false }} gigantamaxInMaxBattles={true} />);
    expect(screen.queryByRole("article", { name: "Gigantamax Charizard" })).not.toBeInTheDocument();
  });
});

describe("megaForms", () => {
  it("reads the API's record of Megas, and its [] for none", () => {
    expect(megaForms(charizard).map((mega) => mega.names.English)).toEqual(["Mega Charizard X", "Mega Charizard Y"]);
    expect(megaForms(makePokemon({ megaEvolutions: [] }))).toEqual([]);
    expect(megaForms(makePokemon({ megaEvolutions: undefined }))).toEqual([]);
  });
});
