// @vitest-environment node
import * as Sentry from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import liveEvents from "@/test/fixtures/live/events.json";
import { json, mockFetch } from "@/test/mockFetch";
import { pngResponse, pngSize } from "@/test/png";
import Image, { alt, contentType, generateStaticParams, revalidate, size } from "./opengraph-image";

const EVENTS_URL = "https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/events.json";
const CLONE = liveEvents.find((event) => event.eventID === "clone-special-raid-day-2026")!;
const params = (eventId: string) => ({ params: Promise.resolve({ eventId }) });

async function render(eventId: string) {
  const response = await Image(params(eventId));
  return new Uint8Array(await response.arrayBuffer());
}

describe("/events/[eventId]/opengraph-image", () => {
  it("draws a 1200×630 PNG for an event, over its banner", async () => {
    mockFetch({ [EVENTS_URL]: json(liveEvents), [CLONE.image]: () => pngResponse("image/jpeg") });
    expect(pngSize(await render(CLONE.eventID))).toEqual({ width: 1200, height: 630 });
  });

  it("draws the banner into the image", async () => {
    mockFetch({ [EVENTS_URL]: json(liveEvents), [CLONE.image]: () => pngResponse() });
    const withBanner = await render(CLONE.eventID);
    mockFetch({ [EVENTS_URL]: json(liveEvents), [CLONE.image]: new TypeError("fetch failed") });
    const withoutBanner = await render(CLONE.eventID);
    expect(Buffer.from(withBanner).equals(Buffer.from(withoutBanner))).toBe(false);
  });

  it("draws the site's own card for an unknown event", async () => {
    mockFetch({ [EVENTS_URL]: json(liveEvents) });
    expect(pngSize(await render("not-an-event"))).toEqual({ width: 1200, height: 630 });
  });

  it("fails during an events outage, so the last good image is kept", async () => {
    mockFetch({ [EVENTS_URL]: new TypeError("fetch failed") });
    await expect(Image(params(CLONE.eventID))).rejects.toThrow("Events feed unavailable");
  });

  it("falls back to the card without its image when the image is corrupt", async () => {
    // A JPEG header followed by junk: it gets past the type check but can't be decoded.
    const corrupt = new Uint8Array([0xff, 0xd8, 0xff, ...Buffer.from("not really a jpeg")]);
    mockFetch({ [EVENTS_URL]: json(liveEvents), [CLONE.image]: () => new Response(corrupt, { headers: { "Content-Type": "image/jpeg" } }) });
    expect(pngSize(await render(CLONE.eventID))).toEqual({ width: 1200, height: 630 });
    expect(Sentry.captureException).toHaveBeenCalledWith(expect.any(Error), { extra: { source: "renderPreview" } });
  });

  it("is a cached 1200×630 PNG, built on first request", async () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(contentType).toBe("image/png");
    expect(alt).toBe("Pokémon GO event card from ProfessorWillow");
    expect(revalidate).toBe(180);
    await expect(generateStaticParams()).resolves.toEqual([]);
  });
});
