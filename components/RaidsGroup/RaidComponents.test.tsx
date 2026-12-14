import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { RaidPokemon } from "@/interfaces/interfaces";
import maxBattlesFixture from "@/test/fixtures/maxbattles.json";
import raidFixture from "@/test/fixtures/raidboss.json";
import { json, mockFetch } from "@/test/mockFetch";
import BattlesDisplay from "./BattlesDisplay";
import BossCard from "./BossCard";
import RaidsDisplay from "./RaidsDisplay";

const RAIDS_URL = "https://pokemon-go-api.github.io/pokemon-go-api/api/raidboss.json";
const MAX_URL = "https://pokemon-go-api.github.io/pokemon-go-api/api/maxbattles.json";

const boss = (overrides: Partial<RaidPokemon> = {}): RaidPokemon => ({
  ...(raidFixture.currentList.lvl5[0] as unknown as RaidPokemon),
  shadow: false,
  ...overrides,
});

const tierHeadings = () =>
  screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);

describe("BossCard", () => {
  it("shows the boss name, image and types", () => {
    render(<BossCard raidBoss={boss()} />);
    expect(screen.getByText("Giratina (Origin Forme)")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Giratina (Origin Forme)" })).toBeInTheDocument();
    expect(screen.getByText("Ghost")).toBeInTheDocument();
    expect(screen.getByText("Dragon")).toBeInTheDocument();
  });

  it("links to the boss's Pokédex page by API id", () => {
    render(<BossCard raidBoss={boss()} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/pokemon/giratina");
  });

  it("marks shadow and possibly-shiny bosses", () => {
    render(<BossCard raidBoss={boss({ shadow: true, shiny: true })} />);
    expect(screen.getByRole("img", { name: "Shadow Raid" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Possible Shiny" })).toBeInTheDocument();
  });

  it("leaves the markers off ordinary bosses", () => {
    render(<BossCard raidBoss={boss({ shadow: false, shiny: false })} />);
    expect(screen.queryByRole("img", { name: "Shadow Raid" })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Possible Shiny" })).not.toBeInTheDocument();
  });

  it("shows the boost weather", () => {
    render(<BossCard raidBoss={boss()} weather={["windy", "fog"]} />);
    const src = screen.getByRole("img", { name: "windy" }).getAttribute("src")!;
    expect(decodeURIComponent(src)).toContain("/weather/windy.webp");
    expect(screen.getByRole("img", { name: "fog" })).toBeInTheDocument();
  });

  it("renders no broken image for unknown weather", () => {
    const { container } = render(<BossCard raidBoss={boss()} weather={["windy", "volcanic"]} />);
    expect(container.querySelectorAll("img:not([src]), img[src='']")).toHaveLength(0);
  });

  it("renders extra content passed as children", () => {
    render(
      <BossCard raidBoss={boss()}>
        <p>CP info</p>
      </BossCard>,
    );
    expect(screen.getByText("CP info")).toBeInTheDocument();
  });
});

describe("RaidsDisplay", () => {
  it("shows tiers from hardest to easiest", async () => {
    mockFetch({ [RAIDS_URL]: json(raidFixture) });
    render(await RaidsDisplay());
    expect(tierHeadings()).toEqual(["Tier 5", "Mega", "Tier 3", "Tier 1"]);
  });

  it("lists the bosses in each tier", async () => {
    mockFetch({ [RAIDS_URL]: json(raidFixture) });
    render(await RaidsDisplay());

    const mega = screen.getByRole("heading", { name: "Mega" }).closest("[data-slot=collapsible]")!;
    expect(within(mega as HTMLElement).getByText("Mega Sableye")).toBeInTheDocument();
  });

  it("hides empty tiers", async () => {
    const withoutTier3 = Object.fromEntries(
      Object.entries(raidFixture.currentList).filter(([list]) => !list.endsWith("lvl3")),
    );
    mockFetch({ [RAIDS_URL]: json({ currentList: withoutTier3 }) });
    render(await RaidsDisplay());
    expect(tierHeadings()).not.toContain("Tier 3");
  });

  it("shows the error message when the API fails", async () => {
    mockFetch({ [RAIDS_URL]: new Response("nope", { status: 500 }) });
    render(await RaidsDisplay());
    expect(screen.getByText(/Something went wrong/)).toBeInTheDocument();
  });

  it("says so when there are no raid bosses", async () => {
    mockFetch({ [RAIDS_URL]: json({ currentList: {} }) });
    render(await RaidsDisplay());
    expect(screen.getByText("No raid bosses right now")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Key" })).not.toBeInTheDocument();
  });

  it("explains the card icons in a key", async () => {
    mockFetch({ [RAIDS_URL]: json(raidFixture) });
    render(await RaidsDisplay());
    const key = screen.getByRole("region", { name: "Key" });
    expect(within(key).getAllByRole("definition").map((dd) => dd.textContent)).toEqual([
      "Weather that boosts this boss",
      "Can be shiny",
      "Shadow raid",
      "Perfect (100% IV) CP when weather boosted",
    ]);
  });

  it("still shows four raid icons for Mega", async () => {
    mockFetch({ [RAIDS_URL]: json(raidFixture) });
    render(await RaidsDisplay());
    const heading = screen.getByRole("heading", { name: "Mega" });
    expect(heading.querySelectorAll('img[src*="RaidBoss"]')).toHaveLength(4);
  });

  it("gives every boss a unique React key", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const giratina = raidFixture.currentList.lvl5[0];
    mockFetch({
      [RAIDS_URL]: json({
        currentList: {
          lvl5: [giratina, { ...giratina, form: "GIRATINA_ALTERED" }],
          shadow_lvl5: [giratina],
        },
      }),
    });

    render(await RaidsDisplay());

    expect(error.mock.calls.flat().join(" ")).not.toMatch(/same key/);
  });
});

describe("tier sections", () => {
  it("collapse and expand from a button inside the tier heading", async () => {
    const user = userEvent.setup();
    mockFetch({ [RAIDS_URL]: json(raidFixture) });
    render(await RaidsDisplay());

    const toggle = within(screen.getByRole("heading", { name: "Mega" })).getByRole("button", {
      name: "Mega",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Mega Sableye")).toBeInTheDocument();

    toggle.focus();
    await user.keyboard("{Enter}");

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Mega Sableye")).not.toBeInTheDocument();
  });

  it("opens a battle boss's shiny from a Shiny button, like raid cards", async () => {
    const user = userEvent.setup();
    mockFetch({ [MAX_URL]: json(maxBattlesFixture) });
    render(await BattlesDisplay());

    await user.click(screen.getAllByRole("button", { name: "Shiny" })[0]);

    expect(screen.getByRole("dialog", { name: /^Shiny / })).toBeInTheDocument();
  });
});

describe("BattlesDisplay", () => {
  it("shows non-empty tiers from 6 down to 1", async () => {
    mockFetch({ [MAX_URL]: json(maxBattlesFixture) });
    render(await BattlesDisplay());
    expect(tierHeadings()).toEqual(["Tier 6", "Tier 5", "Tier 3", "Tier 2", "Tier 1"]);
  });

  it("shows the error message when the API fails", async () => {
    mockFetch({ [MAX_URL]: new TypeError("fetch failed") });
    render(await BattlesDisplay());
    expect(screen.getByText(/Something went wrong/)).toBeInTheDocument();
  });

  it("says so when no Max Battles are on (the API sends an empty list)", async () => {
    mockFetch({ [MAX_URL]: json({ currentList: [] }) });
    render(await BattlesDisplay());
    expect(screen.getByText(/No Max Battles right now/)).toBeInTheDocument();
    expect(screen.queryAllByRole("heading", { level: 2 })).toEqual([]);
  });

  it("explains the card marks in a key", async () => {
    mockFetch({ [MAX_URL]: json(maxBattlesFixture) });
    render(await BattlesDisplay());
    const key = screen.getByRole("region", { name: "Key" });
    expect(within(key).getAllByRole("definition").map((dd) => dd.textContent)).toEqual([
      "Can be shiny",
      "The CP of a perfect (100% IV) catch",
    ]);
  });
});
