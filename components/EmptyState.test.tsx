import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it("shows its message in the site's empty-state style", () => {
    render(<EmptyState className="col-span-full">No Max Battles right now</EmptyState>);
    const box = screen.getByText("No Max Battles right now").parentElement!;
    expect(box).toHaveClass("bg-linear-to-b", "from-foreground/10", "to-card", "rounded-lg", "col-span-full");
  });
});
