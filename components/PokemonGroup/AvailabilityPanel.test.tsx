import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AncestorAvailability, Availability, CurrentEntry } from "@/utils/availabilityTypes";
import { AvailabilityPanel, unavailableMessage } from "./AvailabilityPanel";

const entry = (overrides: Partial<CurrentEntry>): CurrentEntry => ({
  source: "eggs",
  label: "Charmander",
  detail: "1 km egg",
  canBeShiny: false,
  href: "/eggs",
  image: null,
  ...overrides,
});

const nothing: Availability = { current: [], events: [], unavailable: [] };

// Charmander's listings in the live feeds (18 Dec 2026).
const charmander: AncestorAvailability = {
  id: "CHARMANDER",
  name: "Charmander",
  dexNr: 4,
  current: [
    entry({ canBeShiny: true }),
    entry({ source: "research", detail: "Power up Pokémon 3 times", href: "/research" }),
    entry({ source: "rocket", label: "Shadow Charmander", detail: "After beating a Male Grunt", href: "/rocket" }),
  ],
  events: [],
};

describe("AvailabilityPanel", () => {
  it("is a section named Where to get it right now", () => {
    render(<AvailabilityPanel availability={nothing} family={[]} />);
    expect(screen.getByRole("region", { name: "Where to get it right now" })).toBeInTheDocument();
  });

  it("lists each way to get it, with a link to that feed's page", () => {
    render(
      <AvailabilityPanel
        availability={{
          ...nothing,
          current: [
            entry({ source: "raids", label: "Shadow Dialga", detail: "Tier 5 Shadow raid", href: "/raids", canBeShiny: true }),
            entry({ source: "maxBattles", label: "Gigantamax Charizard", detail: "Tier 6 Max Battle", href: "/battles" }),
          ],
        }}
        family={[]}
      />,
    );

    const [raid, maxBattle] = within(screen.getByRole("list", { name: "Where to get it now" })).getAllByRole("listitem");
    expect(raid).toHaveTextContent("Shadow Dialga · Tier 5 Shadow raid");
    expect(raid).toHaveTextContent("Can be shiny");
    expect(within(raid).getByRole("link", { name: "Raids" })).toHaveAttribute("href", "/raids");
    expect(within(maxBattle).getByRole("link", { name: "Max Battles" })).toHaveAttribute("href", "/battles");
    expect(maxBattle).not.toHaveTextContent("Can be shiny");
  });

  it("says when it's in none of them, without claiming it isn't in the wild", () => {
    render(<AvailabilityPanel availability={nothing} family={[]} />);
    expect(screen.getByText(/Not in any of these right now/)).toHaveTextContent("may still appear in the wild");
  });

  it("names feeds that are down instead of implying the Pokémon isn't there", () => {
    render(<AvailabilityPanel availability={{ ...nothing, unavailable: ["raids", "events"] }} family={[]} />);
    expect(screen.getByText("Raid and event data is unavailable right now, so this list may be incomplete.")).toBeInTheDocument();
  });

  it("shows where to get its pre-evolutions in the family box, linking to them", () => {
    render(<AvailabilityPanel availability={nothing} family={[charmander]} />);

    expect(screen.getByRole("heading", { name: "Earlier in its family" })).toBeInTheDocument();
    const rows = within(screen.getByRole("list", { name: "Where to get Charmander" })).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining("Charmander · 1 km egg"),
      expect.stringContaining("Charmander · Power up Pokémon 3 times"),
      expect.stringContaining("Shadow Charmander · After beating a Male Grunt"),
    ]);
    expect(within(rows[0]).getByRole("link", { name: "Charmander" })).toHaveAttribute("href", "/pokemon/charmander");
    expect(within(rows[2]).getByRole("link", { name: "Rocket line-ups" })).toHaveAttribute("href", "/rocket");
  });

  it("has no family box when no pre-evolution is available", () => {
    render(<AvailabilityPanel availability={nothing} family={[]} />);
    expect(screen.queryByText("Earlier in its family")).not.toBeInTheDocument();
  });

  it("explains event times only when there are events", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T14:00:00Z"));
    const { rerender } = render(<AvailabilityPanel availability={nothing} family={[]} />);
    expect(screen.queryByText(/worked out in your browser/)).not.toBeInTheDocument();

    const raidDay = {
      eventID: "clone-special-raid-day-2026",
      name: "Clone Special Raid Day",
      start: "2026-12-19T00:00:00.000",
      end: "2026-12-19T23:59:00.000",
      entries: [{ section: "Raids", label: "Charizard", canBeShiny: false, image: null }],
    };
    rerender(<AvailabilityPanel availability={{ ...nothing, events: [raidDay] }} family={[]} />);
    expect(screen.getByText(/worked out in your browser/)).toBeInTheDocument();
    expect(screen.getByText("Charizard · Raids")).toBeInTheDocument();

    // An event too far off to list gets no note either.
    const farOff = { ...raidDay, start: "2027-02-27T10:00:00.000", end: "2027-02-28T18:00:00.000" };
    rerender(<AvailabilityPanel availability={{ ...nothing, events: [farOff] }} family={[]} />);
    expect(screen.queryByText(/worked out in your browser/)).not.toBeInTheDocument();
  });
});

describe("unavailableMessage", () => {
  it.each([
    [["eggs"], "Egg data is unavailable right now, so this list may be incomplete."],
    [["rocket", "maxBattles", "research"], "Team GO Rocket, Max Battle, and research data is unavailable right now, so this list may be incomplete."],
  ] as const)("writes %j as a sentence", (feeds, message) => {
    expect(unavailableMessage([...feeds])).toBe(message);
  });
});
