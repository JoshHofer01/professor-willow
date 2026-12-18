import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import charizard from "@/test/fixtures/pokemon-charizard.json";
import { HundoCpTable } from "./HundoCpTable";

const charizardForm = { key: "CHARIZARD", name: "Charizard", stats: charizard.stats, types: ["Fire", "Flying"] };

describe("HundoCpTable", () => {
  it("is a section named Hundo CPs", () => {
    render(<HundoCpTable forms={[charizardForm]} />);
    expect(screen.getByRole("region", { name: "Hundo CPs" })).toBeInTheDocument();
  });

  it("shows ranges where there's an IV floor and a single CP elsewhere", () => {
    render(<HundoCpTable forms={[charizardForm]} />);
    const table = screen.getByRole("table", { name: "Perfect IV CP for Charizard at each level" });

    const research = within(table).getByRole("row", { name: /Research rewards/ });
    expect(within(research).getAllByRole("cell").map((c) => c.textContent)).toEqual(["15", "1181–1238"]);

    const level40 = within(table).getByRole("row", { name: /Level 40/ });
    expect(within(level40).getAllByRole("cell").map((c) => c.textContent)).toEqual(["40", "2889"]);

    // A header row plus one row per level.
    expect(within(table).getAllByRole("row")).toHaveLength(9);
  });

  it("labels each table when a Pokémon has forms with their own stats", () => {
    const hisuian = {
      key: "GROWLITHE_HISUIAN",
      name: "Hisuian Growlithe",
      stats: { attack: 142, defense: 92, stamina: 155 },
      types: ["Fire", "Rock"],
    };
    const base = { key: "GROWLITHE", name: "Growlithe", stats: { attack: 136, defense: 93, stamina: 146 }, types: ["Fire"] };

    render(<HundoCpTable forms={[base, hisuian]} />);

    expect(screen.getByRole("heading", { name: "Growlithe" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Hisuian Growlithe" })).toBeInTheDocument();
    const table = screen.getByRole("table", { name: /Hisuian Growlithe/ });
    // The live raid feed's level 20 range for Hisuian Growlithe is 703–755.
    const raids = within(table).getByRole("row", { name: /Raids & eggs/ });
    expect(within(raids).getAllByRole("cell")[1]).toHaveTextContent("703–755");
  });

  it("doesn't label a lone table", () => {
    render(<HundoCpTable forms={[charizardForm]} />);
    expect(screen.queryByRole("heading", { level: 3 })).not.toBeInTheDocument();
  });
});
