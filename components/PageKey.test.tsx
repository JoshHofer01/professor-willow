import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageKey } from "./PageKey";

describe("PageKey", () => {
  const items = [
    { symbol: <span>★</span>, label: "Star", meaning: "Favourite" },
    { symbol: <span>WB</span>, meaning: "Weather boosted" },
  ];

  it("pairs each symbol with its meaning in a labelled region", () => {
    render(<PageKey items={items} />);
    const key = screen.getByRole("region", { name: "Key" });
    expect(within(key).getAllByRole("term").map((dt) => dt.textContent)).toEqual(["★Star", "WB"]);
    expect(within(key).getAllByRole("definition").map((dd) => dd.textContent)).toEqual([
      "Favourite",
      "Weather boosted",
    ]);
  });

  it("names picture-only symbols for screen readers", () => {
    render(<PageKey items={items} />);
    expect(screen.getByText("Star")).toHaveClass("sr-only");
  });

  it("uses more columns as items grow", () => {
    const { container, rerender } = render(<PageKey items={items} />);
    expect(container.querySelector("dl")).toHaveClass("sm:grid-cols-2");
    rerender(<PageKey items={[...items, { symbol: "a", meaning: "c" }, { symbol: "b", meaning: "d" }]} />);
    expect(container.querySelector("dl")).toHaveClass("sm:grid-cols-3", "lg:grid-cols-4");
  });
});
