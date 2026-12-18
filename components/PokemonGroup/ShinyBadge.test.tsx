import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShinyBadge } from "./ShinyBadge";

describe("ShinyBadge", () => {
  it("says the shiny is available", () => {
    render(<ShinyBadge released={true} />);
    expect(screen.getByText("Shiny available")).toBeInTheDocument();
  });

  it("says the shiny isn't released yet", () => {
    render(<ShinyBadge released={false} />);
    expect(screen.getByText("Shiny not yet released")).toBeInTheDocument();
  });

  it("shows nothing when the shiny feed is down, rather than guessing", () => {
    const { container } = render(<ShinyBadge released={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("can name a form", () => {
    render(<ShinyBadge released={true} label="Alolan shiny" />);
    expect(screen.getByText("Alolan shiny available")).toBeInTheDocument();
  });
});
