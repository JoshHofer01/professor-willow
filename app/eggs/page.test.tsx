import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import eggsFixture from "@/test/fixtures/eggs.json";
import { json, mockFetch } from "@/test/mockFetch";
import { EGGS_URL } from "@/utils/getEggs";
import Eggs, { metadata } from "./page";

describe("/eggs", () => {
  it("shows a card per egg distance, shortest first", async () => {
    mockFetch({ [EGGS_URL]: json(eggsFixture) });
    render(await Eggs());
    expect(screen.getByRole("heading", { level: 1, name: "Egg Pool" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "1 km Eggs",
      "2 km Eggs",
      "5 km Eggs",
      "7 km Eggs",
      "10 km Eggs",
      "12 km Eggs",
    ]);
  });

  it("shows each Pokémon's CP, and labels Adventure Sync and gift eggs", async () => {
    mockFetch({ [EGGS_URL]: json(eggsFixture) });
    render(await Eggs());
    const first = eggsFixture[0];
    const tile = screen.getByRole("img", { name: first.name }).closest("li")!;
    expect(within(tile).getByText(`CP ${first.combatPower.max}`)).toBeInTheDocument();
    expect(screen.getAllByText("Adventure Sync rewards")).toHaveLength(2); // 5 km and 10 km
    expect(screen.getAllByText("From gifts")).toHaveLength(1); // 7 km
  });

  it("marks only the rarest tier as Rare", async () => {
    mockFetch({ [EGGS_URL]: json(eggsFixture) });
    render(await Eggs());
    // The fixture has all three tiers the feed uses, so tier 4 is checked too.
    expect(new Set(eggsFixture.map((egg) => egg.rarity))).toEqual(new Set([1, 4, 5]));
    const rareNames = screen
      .getAllByText("Rare")
      .map((badge) => within(badge.closest("li")!).getAllByRole("img")[0].getAttribute("alt"));
    expect(rareNames).toEqual(["Larvesta"]);
  });

  it("shows Rare and Regional together, and neither on an ordinary egg", async () => {
    const ordinary = eggsFixture.find((egg) => egg.rarity === 1)!;
    const both = { ...ordinary, name: "Heracross", rarity: 5, isRegional: true };
    mockFetch({ [EGGS_URL]: json([ordinary, both]) });
    render(await Eggs());

    const tile = screen.getByRole("img", { name: "Heracross" }).closest("li")!;
    expect(within(tile).getByText("Rare")).toBeVisible();
    expect(within(tile).getByText("Regional")).toBeVisible();
    const ordinaryTile = screen.getByRole("img", { name: ordinary.name }).closest("li")!;
    expect(within(ordinaryTile).queryByText(/^(Rare|Regional)$/)).not.toBeInTheDocument();
  });

  it("has no rarity dots and no key", async () => {
    mockFetch({ [EGGS_URL]: json(eggsFixture) });
    render(await Eggs());
    expect(screen.queryByRole("img", { name: /rarity/i })).not.toBeInTheDocument();
    expect(screen.queryByTitle(/rarity/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Key" })).not.toBeInTheDocument();
  });

  it("still marks exactly the eggs that can be shiny", async () => {
    const [shiny, other] = eggsFixture;
    mockFetch({ [EGGS_URL]: json([{ ...shiny, canBeShiny: true }, { ...other, canBeShiny: false }]) });
    render(await Eggs());
    const tileOf = (name: string) => within(screen.getByRole("img", { name }).closest("li")!);
    expect(tileOf(shiny.name).getByRole("img", { name: "Possible Shiny" })).toBeInTheDocument();
    expect(tileOf(other.name).queryByRole("img", { name: "Possible Shiny" })).not.toBeInTheDocument();
  });

  it("outlines each Pokémon only along the bottom, like the Pokédex", async () => {
    mockFetch({ [EGGS_URL]: json(eggsFixture) });
    render(await Eggs());
    const tiles = screen.getAllByRole("listitem");
    expect(tiles).toHaveLength(eggsFixture.length);
    for (const tile of tiles) {
      expect(tile).toHaveClass("rounded-lg", "border-b-2");
      expect(tile).not.toHaveClass("border");
    }
  });

  it("links each Pokémon to its Pokédex page", async () => {
    mockFetch({ [EGGS_URL]: json(eggsFixture) });
    render(await Eggs());
    expect(screen.getAllByRole("link", { name: /^Bulbasaur/ })[0]).toHaveAttribute("href", "/pokemon/bulbasaur");
  });

  it("shows the error message during an outage", async () => {
    mockFetch({ [EGGS_URL]: new TypeError("fetch failed") });
    render(await Eggs());
    expect(screen.getByText(/Something went wrong/)).toBeInTheDocument();
  });

  it("has its own title and canonical URL", () => {
    expect(metadata.title).toBe("Egg Pool | ProfessorWillow");
    expect(metadata.openGraph?.url).toBe("https://professorwillow.me/eggs");
  });
});
