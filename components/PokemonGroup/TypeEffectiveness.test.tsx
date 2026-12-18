import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DefensiveProfile, TypeEffectiveness, TypeMultiplierBadge } from "./TypeEffectiveness";

const listItems = (name: string, container?: HTMLElement) =>
  within(within(container ?? document.body).getByRole("list", { name })).getAllByRole("listitem").map((li) => li.textContent);

describe("TypeMultiplierBadge", () => {
  it("writes the type and its multiplier the way players do", () => {
    render(<TypeMultiplierBadge type="Grass" multiplier={0.390625} />);
    expect(screen.getByText("Grass ×0.39")).toHaveClass("bg-green-500");
  });
});

describe("DefensiveProfile", () => {
  it("lists Charizard's weaknesses and resistances, strongest first", () => {
    render(<DefensiveProfile types={["Fire", "Flying"]} />);
    expect(listItems("Takes more damage from")).toEqual(["Rock ×2.56", "Water ×1.6", "Electric ×1.6"]);
    expect(listItems("Takes less damage from")).toEqual([
      "Grass ×0.39",
      "Bug ×0.39",
      "Fire ×0.625",
      "Fighting ×0.625",
      "Ground ×0.625",
      "Steel ×0.625",
      "Fairy ×0.625",
    ]);
  });
});

describe("TypeEffectiveness", () => {
  it("is a section with one unlabelled profile for a single typing", () => {
    render(<TypeEffectiveness typings={[{ types: ["Fire", "Flying"], names: ["Charizard"] }]} />);
    expect(screen.getByRole("region", { name: "Weaknesses & resistances" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 3 })).not.toBeInTheDocument();
  });

  it("labels one profile per typing when forms differ", () => {
    render(
      <TypeEffectiveness
        typings={[
          { types: ["Rock", "Ground"], names: ["Golem"] },
          { types: ["Rock", "Electric"], names: ["Alolan Golem"] },
        ]}
      />,
    );

    const alolan = screen.getByRole("heading", { name: "Alolan Golem (Rock/Electric)" }).parentElement!;
    expect(screen.getByRole("heading", { name: "Golem (Rock/Ground)" })).toBeInTheDocument();
    // Rock/Electric is doubly weak to Ground; Rock/Ground is doubly weak to Water and Grass.
    expect(listItems("Takes more damage from", alolan)[0]).toBe("Ground ×2.56");
  });
});
