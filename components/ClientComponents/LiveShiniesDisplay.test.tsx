import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NOW } from "@/test/fixtures/events";
import { LiveShiniesDisplay, WIDE_AFTER } from "./LiveShiniesDisplay";

const MINUTE = 60_000;
const at = (offsetMs: number) => new Date(NOW.getTime() + offsetMs).toISOString();

const shiny = (name: string, dexNr: number, start: number, end: number, eventName?: string) => ({
  id: `${dexNr}-${at(start)}`,
  name,
  image: `https://example.test/${dexNr}.png`,
  href: `/pokemon/${name.toLowerCase()}`,
  startDate: at(start),
  endDate: at(end),
  eventName,
});

const liveTiles = (count: number, eventName?: string) =>
  Array.from({ length: count }, (_, i) => shiny(`Mon${i}`, 1000 + i, -MINUTE, MINUTE, eventName));

describe("LiveShiniesDisplay", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  it("shows only Pokémon whose boost window is open", () => {
    render(
      <LiveShiniesDisplay
        boostedShinies={[
          shiny("Pawniard", 624, -60 * MINUTE, 60 * MINUTE),
          shiny("Blitzle", 522, 60 * MINUTE, 120 * MINUTE),
          shiny("Tinkatink", 957, -120 * MINUTE, -60 * MINUTE),
        ]}
      />,
    );

    expect(screen.getByRole("img", { name: "Pawniard" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Blitzle" })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Tinkatink" })).not.toBeInTheDocument();
  });

  it("links each shiny to its Pokédex page", () => {
    render(<LiveShiniesDisplay boostedShinies={[shiny("Pawniard", 624, -MINUTE, MINUTE)]} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/pokemon/pawniard");
  });

  it("shows the image without a link when there's no Pokédex page", () => {
    render(
      <LiveShiniesDisplay
        boostedShinies={[{ ...shiny("Alolan Grimer", 88, -MINUTE, MINUTE), href: null }]}
      />,
    );
    expect(screen.getByRole("img", { name: "Alolan Grimer" })).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("shows an empty state when nothing is boosted", () => {
    render(<LiveShiniesDisplay boostedShinies={[shiny("Blitzle", 522, MINUTE, 2 * MINUTE)]} />);
    expect(screen.getByText("No Boosted Shinies")).toBeInTheDocument();
  });

  it("re-checks the windows every five minutes", () => {
    render(
      <LiveShiniesDisplay boostedShinies={[shiny("Pawniard", 624, 2 * MINUTE, 60 * MINUTE)]} />,
    );
    expect(screen.queryByRole("img", { name: "Pawniard" })).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(5 * MINUTE));

    expect(screen.getByRole("img", { name: "Pawniard" })).toBeInTheDocument();
  });

  it("doesn't label tiles when they all come from one event", () => {
    render(<LiveShiniesDisplay boostedShinies={liveTiles(3, "Lunar New Year 2026")} />);
    expect(screen.queryByText("Lunar New Year 2026")).not.toBeInTheDocument();
    expect(screen.getAllByRole("img")).toHaveLength(3);
  });

  it("groups tiles under their event when several events boost shinies", () => {
    render(
      <LiveShiniesDisplay
        boostedShinies={[
          shiny("Pawniard", 624, -MINUTE, MINUTE, "Pawniard Community Day"),
          shiny("Chingling", 433, -MINUTE, MINUTE, "Chingling Hatch Day"),
          shiny("Bisharp", 625, -MINUTE, MINUTE, "Pawniard Community Day"),
        ]}
      />,
    );

    const headings = screen.getAllByText(/Community Day|Hatch Day/).map((el) => el.textContent);
    expect(headings).toEqual(["Pawniard Community Day", "Chingling Hatch Day"]);
    // Each event's tiles follow its heading, in first-seen order.
    const order = Array.from(document.querySelectorAll("p, img")).map(
      (el) => el.textContent || el.getAttribute("alt"),
    );
    expect(order).toEqual(["Pawniard Community Day", "Pawniard", "Bisharp", "Chingling Hatch Day", "Chingling"]);
  });

  it("labels boosts without an event when they're mixed with event boosts", () => {
    render(
      <LiveShiniesDisplay
        boostedShinies={[shiny("Pawniard", 624, -MINUTE, MINUTE, "Pawniard Community Day"), shiny("Blitzle", 522, -MINUTE, MINUTE)]}
      />,
    );
    expect(screen.getByText("Other boosts")).toBeInTheDocument();
  });

  it(`asks for a wide cell with more than ${WIDE_AFTER} live tiles`, () => {
    const { container } = render(<LiveShiniesDisplay boostedShinies={liveTiles(WIDE_AFTER + 1)} />);
    expect(container.querySelector('[data-widget-span="wide"]')).not.toBeNull();
    expect(screen.getAllByRole("img")).toHaveLength(WIDE_AFTER + 1);
  });

  it(`stays one cell wide with ${WIDE_AFTER} or fewer live tiles`, () => {
    const { container } = render(<LiveShiniesDisplay boostedShinies={liveTiles(WIDE_AFTER)} />);
    expect(container.querySelector("[data-widget-span]")).toBeNull();
  });

  it("only counts live tiles when choosing the width", () => {
    const upcoming = Array.from({ length: 10 }, (_, i) => shiny(`Later${i}`, 2000 + i, MINUTE, 2 * MINUTE));
    const { container } = render(<LiveShiniesDisplay boostedShinies={[...liveTiles(2), ...upcoming]} />);
    expect(container.querySelector("[data-widget-span]")).toBeNull();
  });
});
