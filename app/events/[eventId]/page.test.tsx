import * as Sentry from "@sentry/nextjs";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import leakDuckFixture from "@/test/fixtures/leakduck-events.json";
import { makeEvent } from "@/test/fixtures/events";
import { json, mockFetch } from "@/test/mockFetch";
import { NotFoundError } from "@/test/mocks/navigation";
import { LEAK_DUCK_EVENTS_URL } from "@/utils/leakDuck";
import EventPage, { generateMetadata, generateStaticParams, revalidate } from "./page";

vi.mock("add-to-calendar-button-react", () => ({
  AddToCalendarButton: () => <div data-testid="add-to-calendar" />,
}));

const EVENTS_URL =
  "https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/events.json";
const params = (eventId: string) => ({ params: Promise.resolve({ eventId }) });

const event = makeEvent({ eventID: "pawniard-community-day", name: "Pawniard Community Day" });

// ScrapedDuck's copy of a leak-duck fixture event: same LeekDuck page.
const communityDay = makeEvent({
  eventID: "december-communityday2026",
  name: "December Community Day 2026",
  link: "https://leekduck.com/events/december-communityday2026/",
  start: "2026-12-12T14:00:00.000",
  end: "2026-12-13T17:00:00.000",
});

const feeds = (events: unknown, leakDuck: Parameters<typeof mockFetch>[0][string] = json(leakDuckFixture)) => ({
  [EVENTS_URL]: json(events),
  [LEAK_DUCK_EVENTS_URL]: leakDuck,
});

describe("/events/[eventId]", () => {
  it("renders a known event", async () => {
    mockFetch(feeds([event]));
    await expect(EventPage(params(event.eventID))).resolves.toBeTruthy();
  });

  it("shows the event's description, bonuses and Pokémon from leak-duck", async () => {
    mockFetch(feeds([communityDay]));
    render(await EventPage(params(communityDay.eventID)));

    expect(screen.getByRole("heading", { level: 1, name: "December Community Day 2026" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Bonuses" })).toBeInTheDocument();
    const featured = screen.getByRole("region", { name: "Featured Pokémon" });
    expect(within(featured).getByRole("link", { name: "Pawniard" })).toHaveAttribute("href", "/pokemon/pawniard");
    expect(screen.getByRole("region", { name: "Can learn an event-exclusive move" })).toBeInTheDocument();
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it("credits LeekDuck as the source instead of sending readers there", async () => {
    mockFetch(feeds([communityDay]));
    render(await EventPage(params(communityDay.eventID)));
    expect(screen.getByRole("link", { name: "LeekDuck" })).toHaveAttribute("href", communityDay.link);
    expect(screen.queryByText(/official LeekDuck event page/i)).not.toBeInTheDocument();
  });

  it("still shows the basics when leak-duck is down", async () => {
    mockFetch(feeds([communityDay], new TypeError("fetch failed")));
    render(await EventPage(params(communityDay.eventID)));
    expect(screen.getByRole("heading", { level: 1, name: "December Community Day 2026" })).toBeInTheDocument();
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("returns a 404 for an unknown event", async () => {
    mockFetch(feeds([event]));
    await expect(EventPage(params("nope"))).rejects.toBeInstanceOf(NotFoundError);
  });

  // Was "returns a 404 instead of crashing when the feed is down". An outage
  // now throws instead, so Next.js keeps serving the last good page and
  // search engines never see a 404 for a real event.
  it("fails instead of 404ing when the events feed is down", async () => {
    mockFetch({ [EVENTS_URL]: new TypeError("fetch failed"), [LEAK_DUCK_EVENTS_URL]: json(leakDuckFixture) });
    const page = EventPage(params(event.eventID));
    await expect(page).rejects.toThrow("Events feed unavailable");
    await expect(page).rejects.not.toBeInstanceOf(NotFoundError);
  });

  it("titles the page with the event name", async () => {
    mockFetch(feeds([event]));
    const metadata = await generateMetadata(params(event.eventID));
    expect(metadata.title).toBe("Pawniard Community Day | ProfessorWillow");
    expect(metadata.openGraph?.url).toBe(
      "https://professorwillow.me/events/pawniard-community-day",
    );
  });

  it("describes the event with the first line of LeekDuck's summary", async () => {
    mockFetch(feeds([communityDay]));
    const metadata = await generateMetadata(params(communityDay.eventID));
    expect(metadata.description).toBe(
      "Pokémon from Community Days in 2026 return for an end of the year celebration!",
    );
    expect(metadata.openGraph?.description).toBe(metadata.description);
  });

  it("asks for a large preview card and leaves the image to opengraph-image", async () => {
    mockFetch(feeds([communityDay]));
    const metadata = await generateMetadata(params(communityDay.eventID));
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image", title: "December Community Day 2026 | ProfessorWillow" });
    expect(metadata.openGraph?.images).toBeUndefined();
    expect(metadata.twitter?.images).toBeUndefined();
  });

  it("falls back to a generic description without leak-duck", async () => {
    mockFetch(feeds([event]));
    const metadata = await generateMetadata(params(event.eventID));
    expect(metadata.description).toBe("Learn about Pawniard Community Day event in Pokemon GO!");
  });

  it("titles unknown events as not found", async () => {
    mockFetch(feeds([event]));
    const metadata = await generateMetadata(params("nope"));
    expect(metadata.title).toBe("Not Found | ProfessorWillow");
  });

  it("doesn't title an event 'Not Found' during an outage", async () => {
    mockFetch({ [EVENTS_URL]: new TypeError("fetch failed"), [LEAK_DUCK_EVENTS_URL]: json(leakDuckFixture) });
    await expect(generateMetadata(params(event.eventID))).rejects.toThrow("Events feed unavailable");
  });

  // Guards for the caching set-up; `npm run build`'s prerender manifest is the real check.
  it("is cached for 3 minutes, built on first visit", async () => {
    expect(revalidate).toBe(180);
    await expect(generateStaticParams()).resolves.toEqual([]);
  });
});
