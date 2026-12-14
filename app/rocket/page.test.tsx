import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import rocketFixture from "@/test/fixtures/rocketLineups.json";
import { json, mockFetch } from "@/test/mockFetch";
import { ROCKET_URL } from "@/utils/getRocketLineups";
import Rocket, { metadata } from "./page";

describe("/rocket", () => {
  it("shows the leaders, then the grunts", async () => {
    mockFetch({ [ROCKET_URL]: json(rocketFixture) });
    render(await Rocket());
    const [leaders, grunts] = screen.getAllByRole("heading", { level: 2 });
    expect(leaders).toHaveTextContent("Giovanni & Leaders");
    expect(grunts).toHaveTextContent("Grunts");
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(
      rocketFixture.map((lineup) => lineup.name),
    );
  });

  it("shows all three slots and marks what can be caught", async () => {
    mockFetch({ [ROCKET_URL]: json(rocketFixture) });
    render(await Rocket());
    const giovanni = screen.getByRole("heading", { name: "Giovanni" }).closest("[data-slot=card]") as HTMLElement;
    expect(within(giovanni).getByText("First")).toBeInTheDocument();
    expect(within(giovanni).getByText("Third")).toBeInTheDocument();
    const zekrom = within(giovanni).getByRole("img", { name: "Shadow Zekrom" }).closest("li")!;
    expect(within(zekrom).getByText("(can be caught)")).toBeInTheDocument();
    const persian = within(giovanni).getByRole("img", { name: "Shadow Persian" }).closest("li")!;
    expect(within(persian).queryByText("(can be caught)")).not.toBeInTheDocument();
  });

  it("has a key explaining highlighted tiles, sparkles and battle order", async () => {
    mockFetch({ [ROCKET_URL]: json(rocketFixture) });
    render(await Rocket());
    const key = screen.getByRole("region", { name: "Key" });
    expect(within(key).getAllByRole("definition").map((dd) => dd.textContent)).toEqual([
      "Can be caught after you win",
      "Can be shiny",
      "Battle order: they send out one Pokémon from each column",
    ]);
  });

  it("highlights exactly the catchable Pokémon", async () => {
    mockFetch({ [ROCKET_URL]: json(rocketFixture) });
    const { container } = render(await Rocket());
    const highlighted = Array.from(container.querySelectorAll("[data-catchable]")).map(
      (tile) => tile.querySelector("img")?.getAttribute("alt"),
    );
    const catchable = rocketFixture.flatMap((lineup) =>
      [...lineup.firstPokemon, ...lineup.secondPokemon, ...lineup.thirdPokemon]
        .filter((p) => p.isEncounter)
        .map((p) => `Shadow ${p.name}`),
    );
    expect(highlighted).toEqual(catchable);
  });

  it("links each Pokémon to its Pokédex page", async () => {
    mockFetch({ [ROCKET_URL]: json(rocketFixture) });
    render(await Rocket());
    expect(screen.getAllByRole("link", { name: /^Shadow Zekrom/ })[0]).toHaveAttribute("href", "/pokemon/zekrom");
    expect(screen.getAllByRole("link", { name: /^Shadow Alolan Grimer/ })[0]).toHaveAttribute("href", "/pokemon/grimer");
  });

  it("shows the error message during an outage", async () => {
    mockFetch({ [ROCKET_URL]: new TypeError("fetch failed") });
    render(await Rocket());
    expect(screen.getByText(/Something went wrong/)).toBeInTheDocument();
  });

  it("has its own title and canonical URL", () => {
    expect(metadata.title).toBe("Team GO Rocket Line-ups | ProfessorWillow");
    expect(metadata.openGraph?.url).toBe("https://professorwillow.me/rocket");
  });
});
