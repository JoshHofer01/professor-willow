import * as Sentry from "@sentry/nextjs";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import charizard from "@/test/fixtures/pokemon-charizard.json";
import mrMime from "@/test/fixtures/pokemon-mr_mime.json";
import bulbasaur from "@/test/fixtures/pokemon-bulbasaur.json";
import { EVENTS_URL, RAIDS_URL, liveFeeds } from "@/test/fixtures/liveFeeds";
import { json, mockFetch } from "@/test/mockFetch";
import { NotFoundError } from "@/test/mocks/navigation";
import { RELEASED_SHINIES_URL } from "@/utils/getReleasedShinies";
import PokemonDetails, { generateMetadata, generateStaticParams, revalidate } from "./page";

const API = "https://pokemon-go-api.github.io/pokemon-go-api/api/pokedex/name";
const params = (pokemonName: string) => ({ params: Promise.resolve({ pokemonName }) });

type Routes = Parameters<typeof mockFetch>[0];

/** The Charizard page with every feed answered from the live copies (18 Dec 2026). */
async function renderCharizard(overrides: Routes = {}) {
  mockFetch({ [`${API}/CHARIZARD.json`]: json(charizard), ...liveFeeds(overrides) });
  render(await PokemonDetails(params("charizard")));
}

describe("/pokemon/[pokemonName]", () => {
  it("renders a known Pokémon", async () => {
    mockFetch({ [`${API}/MR_MIME.json`]: json(mrMime), ...liveFeeds() });
    await expect(PokemonDetails(params("mr_mime"))).resolves.toBeTruthy();
  });

  it("shows every section of the hub for Charizard, without a feed failing", async () => {
    await renderCharizard();

    expect(screen.getByRole("heading", { level: 1, name: "Charizard" })).toBeInTheDocument();
    for (const section of [
      "Where to get it right now",
      "Hundo CPs",
      "Weaknesses & resistances",
      "Evolutions",
      "Mega & Gigantamax forms",
      "Stats and moves",
    ]) {
      expect(screen.getByRole("region", { name: section })).toBeInTheDocument();
    }
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it("puts the sections in the mockup's order", async () => {
    await renderCharizard();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Where to get it right now",
      "Hundo CPs",
      "Weaknesses & resistances",
      "Evolutions",
      "Mega & Gigantamax forms",
      "Stats and moves",
    ]);
  });

  it("shows the header's types, dex number and shiny status", async () => {
    await renderCharizard();
    const header = screen.getByRole("banner");
    expect(within(header).getByText("Dex #6 • Gen 1")).toBeInTheDocument();
    expect(within(header).getByText("Fire")).toBeInTheDocument();
    expect(within(header).getByText("Flying")).toBeInTheDocument();
    expect(within(header).getByText("Shiny available")).toBeInTheDocument();
    expect(within(header).getByRole("img", { name: "Charizard" })).toBeInTheDocument();
    expect(within(header).getByRole("img", { name: "Shiny Charizard" })).toBeInTheDocument();
  });

  it("shows one type badge for a single-type Pokémon", async () => {
    mockFetch({ [`${API}/BULBASAUR.json`]: json({ ...bulbasaur, secondaryType: null }), ...liveFeeds() });
    render(await PokemonDetails(params("bulbasaur")));
    const header = screen.getByRole("banner");
    expect(within(header).getByText("Grass")).toBeInTheDocument();
    expect(within(header).queryByText("Poison")).not.toBeInTheDocument();
  });

  it("links to the previous and next Pokémon at the top and bottom", async () => {
    await renderCharizard();
    for (const nav of ["Pokédex navigation", "Pokédex navigation, bottom of page"]) {
      const landmark = screen.getByRole("navigation", { name: nav });
      expect(within(landmark).getByRole("link", { name: "Previous Pokémon: #5 Charmeleon" })).toBeInTheDocument();
      expect(within(landmark).getByRole("link", { name: "Next Pokémon: #7 Squirtle" })).toBeInTheDocument();
    }
  });

  it("lists where to get Charmander in the family box", async () => {
    await renderCharizard();
    const rows = within(screen.getByRole("list", { name: "Where to get Charmander" })).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining("Charmander · 1 km egg"),
      expect.stringContaining("Charmander · Power up Pokémon 3 times"),
      expect.stringContaining("Shadow Charmander · After beating a Male Grunt"),
    ]);
  });

  it("shows the hundo CPs, weaknesses, family, forms and moves from the data", async () => {
    await renderCharizard();
    const cps = screen.getByRole("region", { name: "Hundo CPs" });
    expect(within(within(cps).getByRole("row", { name: /Level 40/ })).getAllByRole("cell")[1]).toHaveTextContent("2889");

    const weak = within(screen.getByRole("region", { name: "Weaknesses & resistances" })).getByRole("list", {
      name: "Takes more damage from",
    });
    expect(weak).toHaveTextContent("Rock ×2.56");

    expect(within(screen.getByRole("region", { name: "Evolutions" })).getByRole("link", { name: "Charmander" })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Mega Charizard X" })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Gigantamax Charizard" })).toBeInTheDocument();

    const moves = screen.getByRole("region", { name: "Stats and moves" });
    expect(within(moves).getByText("Fire Spin")).toBeInTheDocument();
    expect(within(moves).getByText("Blast Burn")).toBeInTheDocument();
    expect(within(moves).getAllByText("Elite").length).toBeGreaterThan(0);
  });

  it("still renders when one feed is down, and says which", async () => {
    await renderCharizard({ [RAIDS_URL]: new Response("Server error", { status: 500 }) });
    expect(screen.getByText("Raid data is unavailable right now, so this list may be incomplete.")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Hundo CPs" })).toBeInTheDocument();
  });

  it("still renders when the events feed is down, listing events as unavailable", async () => {
    await renderCharizard({ [EVENTS_URL]: new TypeError("fetch failed") });
    expect(screen.getByText("Event data is unavailable right now, so this list may be incomplete.")).toBeInTheDocument();
  });

  it("hides the shiny badge rather than guess when the shiny feed is down", async () => {
    await renderCharizard({ [RELEASED_SHINIES_URL]: new TypeError("fetch failed") });
    expect(screen.queryByText(/Shiny available|Shiny not yet released/)).not.toBeInTheDocument();
  });

  it("fails instead of 404ing when the Pokédex API is down", async () => {
    mockFetch({ [`${API}/CHARIZARD.json`]: new Response("Unavailable", { status: 503 }), ...liveFeeds() });
    const page = PokemonDetails(params("charizard"));
    await expect(page).rejects.toThrow("Pokédex API unavailable");
    await expect(page).rejects.not.toBeInstanceOf(NotFoundError);
  });

  it("returns a 404 for an unknown Pokémon", async () => {
    mockFetch({ [`${API}/MISSINGNO.json`]: new Response("Not found", { status: 404 }) });
    await expect(PokemonDetails(params("missingno"))).rejects.toBeInstanceOf(NotFoundError);
  });

  it("titles unknown Pokémon as not found", async () => {
    mockFetch({ [`${API}/MISSINGNO.json`]: new Response("Not found", { status: 404 }) });
    const metadata = await generateMetadata(params("missingno"));
    expect(metadata.title).toBe("Not Found | ProfessorWillow");
  });

  it("titles the page with the Pokémon's display name", async () => {
    mockFetch({ [`${API}/MR_MIME.json`]: json(mrMime) });
    const metadata = await generateMetadata(params("mr_mime"));
    expect(metadata.title).toBe("Mr. Mime | ProfessorWillow");
  });

  it("describes what the page answers, for search results", async () => {
    mockFetch({ [`${API}/CHARIZARD.json`]: json(charizard) });
    const metadata = await generateMetadata(params("charizard"));
    expect(metadata.description).toBe(
      "Charizard in Pokémon GO: where to find it right now, hundo CPs, weaknesses and evolutions.",
    );
    expect(metadata.openGraph?.description).toBe(metadata.description);
  });

  it("asks for a large preview card and leaves the image to opengraph-image", async () => {
    mockFetch({ [`${API}/CHARIZARD.json`]: json(charizard) });
    const metadata = await generateMetadata(params("charizard"));
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image", title: "Charizard | ProfessorWillow" });
    // Setting images here would override the generated image.
    expect(metadata.openGraph?.images).toBeUndefined();
    expect(metadata.twitter?.images).toBeUndefined();
  });

  it("uses the lowercase slug as the canonical Open Graph URL", async () => {
    mockFetch({ [`${API}/MR_MIME.json`]: json(mrMime) });
    const metadata = await generateMetadata(params("MR_MIME"));
    expect(metadata.openGraph?.url).toBe("https://professorwillow.me/pokemon/mr_mime");
  });

  // Guards for the caching set-up; `npm run build`'s prerender manifest is the real check.
  it("is cached for 3 minutes, built on first visit", async () => {
    expect(revalidate).toBe(180);
    await expect(generateStaticParams()).resolves.toEqual([]);
  });
});
