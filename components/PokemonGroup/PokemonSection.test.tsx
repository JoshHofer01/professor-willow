import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PokemonSection } from "./PokemonSection";

describe("PokemonSection", () => {
  it("is a region named by its heading", () => {
    render(
      <PokemonSection title="Weaknesses & resistances">
        <p>Body</p>
      </PokemonSection>,
    );
    const region = screen.getByRole("region", { name: "Weaknesses & resistances" });
    expect(region).toContainElement(screen.getByText("Body"));
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Weaknesses & resistances");
  });

  it("gives sections with different titles different heading ids", () => {
    render(
      <>
        <PokemonSection title="Hundo CPs">a</PokemonSection>
        <PokemonSection title="Evolutions">b</PokemonSection>
      </>,
    );
    const [first, second] = screen.getAllByRole("heading", { level: 2 });
    expect(first.id).not.toBe(second.id);
    expect(screen.getByRole("region", { name: "Evolutions" })).toHaveTextContent("b");
  });
});
