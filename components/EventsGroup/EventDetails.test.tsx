import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeEvent } from "@/test/fixtures/events";
import type { EventContent } from "@/utils/eventContent";
import EventDetails from "./EventDetails";

vi.mock("add-to-calendar-button-react", () => ({
  AddToCalendarButton: () => <div data-testid="add-to-calendar" />,
}));

const event = makeEvent({ name: "Chingling Hatch Day", link: "https://leekduck.com/events/chingling-hatch-day-2026/" });

const content: EventContent = {
  description: [
    "Chingling Hatch Day features more Chingling hatching from 2 km Eggs and an increased chance of hatching Shiny Chingling!",
    "The Chingling Hatch Day event will take place on December 26, 2026 from 11 am to 5 pm local time.",
  ],
  bonuses: ["Increased chance to hatch Shiny Chingling", "2× Hatch Candy"],
  sections: [
    {
      key: "features",
      title: "Featured Pokémon",
      pokemon: [
        {
          name: "Chingling",
          image: "https://cdn.leekduck.com/assets/img/pokemon_icons/pokemon_icon_433_00.png",
          canBeShiny: true,
          href: "/pokemon/chingling",
        },
        { name: "Mystery Pokémon", image: null, canBeShiny: false, href: null },
      ],
    },
  ],
  source: "leak-duck",
};

const empty: EventContent = { description: [], bonuses: [], sections: [], source: null };

describe("EventDetails", () => {
  it("titles the page with the event's name", () => {
    render(<EventDetails event={event} content={content} />);
    expect(screen.getByRole("heading", { level: 1, name: "Chingling Hatch Day" })).toBeInTheDocument();
  });

  it("shows LeekDuck's summary, a paragraph per line", () => {
    render(<EventDetails event={event} content={content} />);
    expect(screen.getByText(/features more Chingling hatching/)).toBeInTheDocument();
    expect(screen.getByText(/will take place on December 26/)).toBeInTheDocument();
  });

  it("lists the bonuses", () => {
    render(<EventDetails event={event} content={content} />);
    const bonuses = screen.getByRole("region", { name: "Bonuses" });
    expect(within(bonuses).getAllByRole("listitem").map((li) => li.textContent)).toEqual(content.bonuses);
  });

  it("shows each section's Pokémon, linked, with the shiny mark", () => {
    render(<EventDetails event={event} content={content} />);
    const featured = screen.getByRole("list", { name: "Featured Pokémon" });
    const [chingling, mystery] = within(featured).getAllByRole("listitem");

    expect(within(chingling).getByRole("link", { name: /Chingling/ })).toHaveAttribute("href", "/pokemon/chingling");
    expect(within(chingling).getByRole("img", { name: "Possible Shiny" })).toBeInTheDocument();
    // No image and no Pokédex page: just its name.
    expect(mystery).toHaveTextContent("Mystery Pokémon");
    expect(within(mystery).queryByRole("link")).not.toBeInTheDocument();
  });

  it("credits LeekDuck as the source", () => {
    render(<EventDetails event={event} content={content} />);
    const credit = screen.getByRole("link", { name: "LeekDuck" });
    expect(credit).toHaveAttribute("href", event.link);
    expect(credit).toHaveAttribute("target", "_blank");
    expect(credit.parentElement).toHaveTextContent("Source: LeekDuck");
  });

  it("shows repeated bonuses and Pokémon without React key clashes", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const repeated: EventContent = {
      ...content,
      bonuses: ["2× Hatch Candy", "2× Hatch Candy"],
      sections: [
        {
          key: "spawns",
          title: "Wild encounters",
          pokemon: [
            { name: "Pikachu", image: "https://cdn.leekduck.com/assets/img/pokemon_icons/pokemon_icon_025_00.png", canBeShiny: false, href: "/pokemon/pikachu" },
            { name: "Pikachu", image: "https://cdn.leekduck.com/assets/img/pokemon_icons/pokemon_icon_025_00.png", canBeShiny: false, href: "/pokemon/pikachu" },
          ],
        },
      ],
    };

    render(<EventDetails event={event} content={repeated} />);

    expect(within(screen.getByRole("region", { name: "Bonuses" })).getAllByRole("listitem")).toHaveLength(2);
    expect(within(screen.getByRole("list", { name: "Wild encounters" })).getAllByRole("listitem")).toHaveLength(2);
    expect(errors.mock.calls.flat().join(" ")).not.toMatch(/same key/);
  });

  it("shows only the basics without leak-duck's details", () => {
    render(<EventDetails event={event} content={empty} />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "LeekDuck" })).toBeInTheDocument();
  });
});
