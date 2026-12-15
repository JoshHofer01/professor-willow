import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import researchFixture from "@/test/fixtures/research.json";
import { json, mockFetch } from "@/test/mockFetch";
import shinyFixture from "@/test/fixtures/shiny_pokemon.json";
import { EGGS_URL } from "@/utils/getEggs";
import { RELEASED_SHINIES_URL } from "@/utils/getReleasedShinies";
import { RESEARCH_URL } from "@/utils/getResearch";
import ResearchDisplay from "./ResearchDisplay";


/** The research feed plus the two feeds that fill in shininess. */
const feeds = (research: Parameters<typeof mockFetch>[0][string]) => ({
  [RESEARCH_URL]: research,
  [RELEASED_SHINIES_URL]: json(shinyFixture),
  [EGGS_URL]: json([]),
});

describe("ResearchDisplay", () => {
  it("shows each task with its reward Pokémon", async () => {
    mockFetch(feeds(json(researchFixture)));
    render(await ResearchDisplay());

    expect(screen.getAllByText(/Catch 13 Ghost-type Pokémon/)).toHaveLength(1);
    const firstReward = researchFixture[0].rewards[0].name;
    expect(screen.getAllByRole("img", { name: firstReward }).length).toBeGreaterThan(0);
  });

  it("shows each reward's 100% CP without opening anything", async () => {
    mockFetch(feeds(json(researchFixture)));
    render(await ResearchDisplay());
    const reward = researchFixture[3].rewards[0]; // Lapras
    const tile = screen.getByRole("link", { name: new RegExp(`^${reward.name}, 100% CP`) });
    expect(within(tile).getByText(`CP ${reward.combatPower.max}`)).toBeVisible();
  });

  it("links each reward to its Pokédex page, with its CP and shininess in the name", async () => {
    expect(researchFixture[3].rewards[0].canBeShiny).toBe(false);
    mockFetch(feeds(json(researchFixture)));
    render(await ResearchDisplay());
    const lapras = researchFixture[3].rewards[0];
    // The feed says Lapras can't be shiny; the released-shiny list says it can.
    const link = screen.getByRole("link", { name: `Lapras, 100% CP ${lapras.combatPower.max}, can be shiny` });
    expect(link).toHaveAttribute("href", "/pokemon/lapras");
    expect(screen.getAllByRole("link", { name: /^Zubat wearing a top hat/ })[0]).toHaveAttribute(
      "href",
      "/pokemon/zubat",
    );
  });

  it("explains the tile marks in a key", async () => {
    mockFetch(feeds(json(researchFixture)));
    render(await ResearchDisplay());
    const key = screen.getByRole("region", { name: "Key" });
    expect(within(key).getAllByRole("definition").map((dd) => dd.textContent)).toEqual([
      "Can be shiny",
      "The CP of a perfect (100% IV) encounter",
      "Open that Pokémon's Pokédex page",
    ]);
  });

  describe("search", () => {
    async function renderAndSearch(text: string) {
      const user = userEvent.setup();
      mockFetch(feeds(json(researchFixture)));
      render(await ResearchDisplay());
      await user.type(screen.getByRole("searchbox", { name: "Search tasks or Pokémon" }), text);
    }
    const taskTitles = () => screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);

    it("finds tasks by their text", async () => {
      await renderAndSearch("nice throws");
      expect(taskTitles()).toEqual(["Make 6 Nice Throws"]);
      expect(screen.getByText("1 of 4 tasks")).toBeInTheDocument();
    });

    it("finds tasks by a reward Pokémon's name", async () => {
      await renderAndSearch("zubat");
      expect(taskTitles()).toEqual(["Catch 13 Ghost-type Pokémon", "Win a raid"]);
    });

    it("says so when nothing matches", async () => {
      await renderAndSearch("mewtwo");
      expect(taskTitles()).toEqual([]);
      expect(screen.getByText("No tasks or Pokémon match “mewtwo”")).toBeInTheDocument();
    });

    it("shows every task when the search is cleared", async () => {
      const user = userEvent.setup();
      mockFetch(feeds(json(researchFixture)));
      render(await ResearchDisplay());
      const box = screen.getByRole("searchbox", { name: "Search tasks or Pokémon" });
      await user.type(box, "lapras");
      await user.clear(box);
      expect(taskTitles()).toHaveLength(4);
      expect(screen.getByText("4 tasks")).toBeInTheDocument();
    });
  });

  it("doesn't show ScrapedDuck's <span> markup", async () => {
    mockFetch(feeds(json(researchFixture)));
    const { container } = render(await ResearchDisplay());
    expect(container.textContent).not.toContain("<span>");
  });

  it("handles repeated task texts without duplicate keys", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    mockFetch(feeds(json(researchFixture)));

    render(await ResearchDisplay());

    expect(error.mock.calls.flat().join(" ")).not.toMatch(/same key/);
  });

  it("keeps rewards that share a name but not a sprite, without duplicate keys", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const task = researchFixture[0];
    const reward = task.rewards[0];
    const variant = { ...reward, image: `${reward.image}?variant` };
    mockFetch(feeds(json([{ ...task, rewards: [reward, variant] }])));

    render(await ResearchDisplay());

    expect(screen.getAllByRole("img", { name: reward.name })).toHaveLength(2);
    expect(error.mock.calls.flat().join(" ")).not.toMatch(/same key/);
  });

  it("shows a reward repeated with the same name and sprite only once", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const task = researchFixture[0];
    const reward = task.rewards[0];
    mockFetch(feeds(json([{ ...task, rewards: [reward, { ...reward }] }])));

    render(await ResearchDisplay());

    expect(screen.getAllByRole("img", { name: reward.name })).toHaveLength(1);
    expect(error.mock.calls.flat().join(" ")).not.toMatch(/same key/);
  });

  it("shows the error message when the feed fails", async () => {
    mockFetch(feeds(new Response("nope", { status: 500 })));
    render(await ResearchDisplay());
    expect(screen.getByText(/Something went wrong/)).toBeInTheDocument();
  });

  it("says so when there are no research tasks", async () => {
    mockFetch(feeds(json([])));
    render(await ResearchDisplay());
    expect(screen.getByText("No research tasks listed right now")).toBeInTheDocument();
  });

  it("names each reward under its sprite", async () => {
    mockFetch(feeds(json(researchFixture)));
    render(await ResearchDisplay());
    const link = screen.getAllByRole("link", { name: /^Lapras/ })[0];
    expect(within(link).getByText("Lapras")).toBeVisible();
  });

  it("outlines each reward only along the bottom, like the Pokédex, linked or not", async () => {
    const task = researchFixture[3];
    const [lapras] = task.rewards;
    const unknown = { ...lapras, name: "Notapokemon", image: "https://example.com/unknown.png" };
    mockFetch(feeds(json([{ ...task, rewards: [lapras, unknown] }])));
    render(await ResearchDisplay());

    const linked = screen.getByRole("link", { name: /^Lapras/ });
    const unlinkedItem = screen.getByRole("img", { name: "Notapokemon" }).closest("li")!;
    expect(within(unlinkedItem).queryByRole("link")).not.toBeInTheDocument();
    for (const tile of [linked, unlinkedItem.firstElementChild!]) {
      expect(tile).toHaveClass("rounded-lg", "border-b-2");
      expect(tile).not.toHaveClass("border");
    }
  });

  it("titles each task card as a heading", async () => {
    mockFetch(feeds(json(researchFixture)));
    render(await ResearchDisplay());
    expect(screen.getAllByRole("heading", { level: 2 })[0]).toHaveTextContent(
      researchFixture[0].text.replace(/<[^>]*>/g, "").trim(),
    );
  });
});
