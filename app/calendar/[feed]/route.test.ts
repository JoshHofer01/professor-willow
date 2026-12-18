// @vitest-environment node
import * as Sentry from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import liveEvents from "@/test/fixtures/live/events.json";
import { json, mockFetch } from "@/test/mockFetch";
import { GET } from "./route";

const EVENTS_URL = "https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/events.json";

const get = (feed: string) =>
  GET(new Request(`https://professorwillow.me/calendar/${feed}`), { params: Promise.resolve({ feed }) });

describe("/calendar/[feed]", () => {
  it("serves an iCalendar feed with caching headers", async () => {
    mockFetch({ [EVENTS_URL]: json(liveEvents) });
    const response = await get("all.ics");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/calendar; charset=utf-8");
    expect(response.headers.get("content-disposition")).toBe('inline; filename="all.ics"');
    expect(response.headers.get("cache-control")).toContain("s-maxage=3600");

    const body = await response.text();
    expect(body.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(body.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(body).toContain("UID:clone-special-raid-day-2026@professorwillow.me");
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it("only lists the feed's own events", async () => {
    mockFetch({ [EVENTS_URL]: json(liveEvents) });
    const body = await (await get("community-days.ics")).text();
    const categories = [...body.matchAll(/^CATEGORIES:(.*)\r$/gm)].map((match) => match[1]);
    expect(categories.length).toBeGreaterThan(0);
    expect(new Set(categories)).toEqual(new Set(["Community Day"]));
  });

  it.each(["nope.ics", "all", "__proto__", "toString"])("returns a 404 for the unknown feed %j", async (feed) => {
    const stub = mockFetch({});
    const response = await get(feed);
    expect(response.status).toBe(404);
    expect(stub).not.toHaveBeenCalled();
  });

  it("returns a 503, never an empty calendar, when the events feed is down", async () => {
    mockFetch({ [EVENTS_URL]: new TypeError("fetch failed") });
    const response = await get("all.ics");

    expect(response.status).toBe(503);
    expect(response.headers.get("retry-after")).toBe("3600");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.text()).not.toContain("BEGIN:VCALENDAR");
  });
});
