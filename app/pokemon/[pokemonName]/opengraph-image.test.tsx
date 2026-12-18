// @vitest-environment node
import * as Sentry from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import charizard from "@/test/fixtures/pokemon-charizard.json";
import bulbasaur from "@/test/fixtures/pokemon-bulbasaur.json";
import { json, mockFetch } from "@/test/mockFetch";
import { pngResponse, pngSize } from "@/test/png";
import { getPkmnImgUrl } from "@/utils/getPkmnImgUrl";
import Image, { alt, contentType, generateStaticParams, revalidate, size } from "./opengraph-image";

const API = "https://pokemon-go-api.github.io/pokemon-go-api/api/pokedex/name";
const params = (pokemonName: string) => ({ params: Promise.resolve({ pokemonName }) });

/** Renders the route's image, reading the whole body so rendering errors surface. */
async function render(pokemonName: string) {
  const response = await Image(params(pokemonName));
  return new Uint8Array(await response.arrayBuffer());
}

describe("/pokemon/[pokemonName]/opengraph-image", () => {
  it("draws a 1200×630 PNG for Charizard", async () => {
    mockFetch({ [`${API}/CHARIZARD.json`]: json(charizard), [getPkmnImgUrl(6)]: () => pngResponse() });
    expect(pngSize(await render("charizard"))).toEqual({ width: 1200, height: 630 });
  });

  it("draws the Pokémon's art into the image", async () => {
    mockFetch({ [`${API}/CHARIZARD.json`]: json(charizard), [getPkmnImgUrl(6)]: () => pngResponse() });
    const withArt = await render("charizard");
    mockFetch({ [`${API}/CHARIZARD.json`]: json(charizard), [getPkmnImgUrl(6)]: new TypeError("fetch failed") });
    const withoutArt = await render("charizard");
    expect(Buffer.from(withArt).equals(Buffer.from(withoutArt))).toBe(false);
  });

  it("still draws the card when the art can't be fetched", async () => {
    mockFetch({ [`${API}/CHARIZARD.json`]: json(charizard), [getPkmnImgUrl(6)]: new TypeError("fetch failed") });
    expect(pngSize(await render("charizard"))).toEqual({ width: 1200, height: 630 });
  });

  it("draws names the font can't spell, such as Nidoran♀", async () => {
    const nidoran = { ...bulbasaur, id: "NIDORAN_FEMALE", dexNr: 29, names: { English: "Nidoran♀" } };
    mockFetch({ [`${API}/NIDORAN_FEMALE.json`]: json(nidoran), [getPkmnImgUrl(29)]: () => pngResponse() });
    expect(pngSize(await render("nidoran_female"))).toEqual({ width: 1200, height: 630 });
  });

  it("draws the site's own card for an unknown Pokémon", async () => {
    mockFetch({ [`${API}/MISSINGNO.json`]: new Response("Not found", { status: 404 }) });
    expect(pngSize(await render("missingno"))).toEqual({ width: 1200, height: 630 });
  });

  it("fails during an API outage, so the last good image is kept", async () => {
    mockFetch({ [`${API}/CHARIZARD.json`]: new Response("Unavailable", { status: 503 }) });
    await expect(Image(params("charizard"))).rejects.toThrow("Pokédex API unavailable");
  });

  it("falls back to the card without its image when the image is corrupt", async () => {
    // A JPEG header followed by junk: it gets past the type check but can't be decoded.
    const corrupt = new Uint8Array([0xff, 0xd8, 0xff, ...Buffer.from("not really a jpeg")]);
    mockFetch({ [`${API}/CHARIZARD.json`]: json(charizard), [getPkmnImgUrl(6)]: () => new Response(corrupt, { headers: { "Content-Type": "image/jpeg" } }) });
    expect(pngSize(await render("charizard"))).toEqual({ width: 1200, height: 630 });
    expect(Sentry.captureException).toHaveBeenCalledWith(expect.any(Error), { extra: { source: "renderPreview" } });
  });

  // Guards for the set-up; the build's prerender manifest is the real check.
  it("is a cached 1200×630 PNG, built on first request", async () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(contentType).toBe("image/png");
    expect(alt).toBe("Pokémon GO Pokédex card from ProfessorWillow");
    expect(revalidate).toBe(86400);
    await expect(generateStaticParams()).resolves.toEqual([]);
  });
});
