// @vitest-environment node
import { describe, expect, it } from "vitest";
import charizard from "@/test/fixtures/pokemon-charizard.json";
import { makeEvent } from "@/test/fixtures/events";
import { makePokemon } from "@/test/fixtures/pokemon";
import { mockFetch } from "@/test/mockFetch";
import { TINY_PNG, pngResponse } from "@/test/png";
import type { PokemonData } from "@/interfaces/interfaces";
import { cardText, eventCard, eventDates, fetchImageDataUrl, pokemonCard, sniffImageType } from "./previewCards";

describe("pokemonCard", () => {
  it("summarises Charizard: number, types, raid CPs and top weaknesses", () => {
    expect(pokemonCard(charizard as unknown as PokemonData)).toEqual({
      name: "Charizard",
      dexNr: 6,
      generation: 1,
      types: ["Fire", "Flying"],
      raidCp: { min: 1574, max: 1651 },
      boostedCp: { min: 1968, max: 2064 },
      // Water and Electric tie at 1.6; the type chart's order breaks the tie.
      weakTo: [
        { type: "Rock", multiplier: 2.56 },
        { type: "Water", multiplier: 1.6 },
        { type: "Electric", multiplier: 1.6 },
      ],
    });
  });

  it("writes ♀ and ♂, which the preview font lacks, as (F) and (M)", () => {
    expect(pokemonCard(makePokemon({ names: { English: "Nidoran♀" } })).name).toBe("Nidoran (F)");
    expect(cardText("Nidoran♂")).toBe("Nidoran (M)");
  });
});

describe("eventDates", () => {
  it.each([
    ["2026-12-19T00:00:00.000", "2026-12-19T23:59:00.000", "Sat 19 Dec 2026"],
    ["2026-12-17T10:00:00.000", "2026-12-21T20:00:00.000", "17 Dec – 21 Dec 2026"],
    ["2026-12-29T10:00:00.000", "2027-01-04T20:00:00.000", "29 Dec 2026 – 4 Jan 2027"],
    // Global events: the date written in the UTC time.
    ["2026-12-15T21:00:00.000Z", "2026-12-22T21:00:00.000Z", "15 Dec – 22 Dec 2026"],
    ["2026-12-19T10:00:00.000", null, "Sat 19 Dec 2026"],
    [null, null, "Dates TBA"],
    ["TBA", "2026-12-19T10:00:00.000", "Dates TBA"],
  ])("%s → %s is %j", (start, end, text) => {
    expect(eventDates(start, end)).toBe(text);
  });

  it("reads the date as written, whatever the server's time zone", () => {
    process.env.TZ = "Pacific/Kiritimati";
    try {
      expect(eventDates("2026-12-19T00:00:00.000", "2026-12-19T23:59:00.000")).toBe("Sat 19 Dec 2026");
    } finally {
      process.env.TZ = "UTC";
    }
  });
});

describe("eventCard", () => {
  it("has the event's name, heading and dates", () => {
    const event = makeEvent({ name: "Clone Special Raid Day", heading: "Raid Day", start: "2026-12-19T00:00:00.000", end: "2026-12-19T23:59:00.000" });
    expect(eventCard(event)).toEqual({ name: "Clone Special Raid Day", heading: "Raid Day", dates: "Sat 19 Dec 2026" });
  });
});

const JPEG_START = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const WEBP_START = new Uint8Array([...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from("WEBPVP8 ")]);

describe("sniffImageType", () => {
  it("recognises PNG and JPEG, and nothing else", () => {
    expect(sniffImageType(TINY_PNG)).toBe("image/png");
    expect(sniffImageType(JPEG_START)).toBe("image/jpeg");
    expect(sniffImageType(WEBP_START)).toBeNull();
    expect(sniffImageType(new Uint8Array())).toBeNull();
  });
});

describe("fetchImageDataUrl", () => {
  const URL = "https://example.test/art.png";

  it("returns a PNG as a data URL, cached by Next", async () => {
    const stub = mockFetch({ [URL]: () => pngResponse() });
    expect(await fetchImageDataUrl(URL, 86400)).toBe(`data:image/png;base64,${TINY_PNG.toString("base64")}`);
    expect(stub).toHaveBeenCalledWith(URL, { next: { revalidate: 86400 } });
  });

  it("accepts JPEG", async () => {
    mockFetch({ [URL]: () => new Response(JPEG_START, { headers: { "Content-Type": "image/jpeg" } }) });
    expect(await fetchImageDataUrl(URL, 60)).toMatch(/^data:image\/jpeg;base64,/);
  });

  it("goes by the image's bytes, not its label", async () => {
    // A PNG served as image/jpeg would otherwise crash the renderer.
    mockFetch({ [URL]: () => pngResponse("image/jpeg") });
    expect(await fetchImageDataUrl(URL, 60)).toMatch(/^data:image\/png;base64,/);
  });

  it.each([
    ["WebP, which the renderer can't read", () => new Response(WEBP_START, { headers: { "Content-Type": "image/webp" } })],
    ["HTML served as an image", () => new Response("<html>", { headers: { "Content-Type": "image/png" } })],
    ["a 404", () => new Response("Not found", { status: 404 })],
    ["a network failure", () => new TypeError("fetch failed")],
  ])("is null for %s", async (_, response) => {
    mockFetch({ [URL]: response });
    expect(await fetchImageDataUrl(URL, 60)).toBeNull();
  });

  it("is null without a URL, without fetching", async () => {
    const stub = mockFetch({});
    expect(await fetchImageDataUrl(null, 60)).toBeNull();
    expect(stub).not.toHaveBeenCalled();
  });
});
