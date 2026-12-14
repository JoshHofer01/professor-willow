import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import TopNav from "./TopNav";

describe("TopNav", () => {
  it("links home from the logo", () => {
    render(<TopNav />);
    expect(screen.getByRole("link", { name: "ProfessorWillow" })).toHaveAttribute("href", "/");
  });

  it("links straight to pages without a menu", () => {
    render(<TopNav />);
    expect(screen.getByRole("link", { name: "Pokedex" })).toHaveAttribute("href", "/pokemon?gen=1");
    expect(screen.getByRole("link", { name: "Research" })).toHaveAttribute("href", "/research");
  });

  it("opens a menu of sub-pages with descriptions", async () => {
    const user = userEvent.setup();
    render(<TopNav />);

    await user.click(screen.getByRole("button", { name: "Raids" }));

    expect(await screen.findByRole("link", { name: /max battles/i })).toHaveAttribute("href", "/battles");
    expect(screen.getByText(/view all max battle pokemon/i)).toBeInTheDocument();
  });

  it("keeps Eggs and Team GO Rocket in the More menu, not the bar", async () => {
    const user = userEvent.setup();
    render(<TopNav />);
    // Rendered like every page, but hidden from the bar at every width.
    expect(screen.getByRole("link", { name: "Eggs" }).closest("li")).toHaveClass("hidden");
    expect(screen.getByRole("link", { name: "Team GO Rocket" }).closest("li")).toHaveClass("hidden");

    await user.click(screen.getByRole("button", { name: "More" }));

    expect(await screen.findByRole("link", { name: /egg pool/i })).toHaveAttribute("href", "/eggs");
    expect(screen.getByRole("link", { name: /giovanni, leader and grunt line-ups/i })).toHaveAttribute("href", "/rocket");
  });

  it("hides More's Pokedex and Research links where the bar already shows them", async () => {
    const user = userEvent.setup();
    render(<TopNav />);
    await user.click(screen.getByRole("button", { name: "More" }));

    const pokedex = await screen.findByRole("link", { name: /view a list of all 1,025/i });
    expect(pokedex.closest("li")).toHaveClass("sm:hidden");
    expect(screen.getByRole("link", { name: /research rewards/i }).closest("li")).toHaveClass("sm:hidden");
    expect(screen.getByRole("link", { name: /egg pool/i }).closest("li")).not.toHaveClass("sm:hidden");
  });
});
