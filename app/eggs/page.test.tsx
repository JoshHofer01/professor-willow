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

  it("shows each Pokémon's CP and rarity, and labels Adventure Sync and gift eggs", async () => {
    mockFetch({ [EGGS_URL]: json(eggsFixture) });
    render(await Eggs());
    const first = eggsFixture[0];
    const tile = screen.getByRole("img", { name: first.name }).closest("li")!;
    expect(within(tile).getByText(`CP ${first.combatPower.max}`)).toBeInTheDocument();
    expect(within(tile).getByRole("img", { name: `Rarity ${first.rarity} of 5` })).toBeInTheDocument();
    expect(screen.getAllByText("Adventure Sync rewards")).toHaveLength(2); // 5 km and 10 km
    expect(screen.getAllByText("From gifts")).toHaveLength(1); // 7 km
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
