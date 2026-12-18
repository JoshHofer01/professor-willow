// @vitest-environment node
import { describe, expect, it } from "vitest";
import liveEvents from "@/test/fixtures/live/events.json";
import { makeEvent } from "@/test/fixtures/events";
import { json, mockFetch } from "@/test/mockFetch";
import type { GameEvent } from "@/interfaces/interfaces";
import {
  CALENDAR_FEEDS,
  buildCalendar,
  calendarUrl,
  escapeText,
  eventsForFeed,
  foldLine,
  toIcsDateTime,
} from "./calendar";
import { fetchEvents } from "./getEvents";

const EVENTS_URL = "https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/events.json";
const NOW = new Date("2026-12-18T15:00:00.000Z");

/** The live ScrapedDuck feed (18 Dec 2026), through the same fetch the site uses. */
async function live(): Promise<GameEvent[]> {
  mockFetch({ [EVENTS_URL]: json(liveEvents) });
  return (await fetchEvents())!;
}

/** Unfolds a calendar and splits it into its VEVENTs' property maps. */
function parse(ics: string) {
  const unfolded = ics.replace(/\r\n /g, "");
  const lines = unfolded.split("\r\n").filter(Boolean);
  const events: Record<string, string>[] = [];
  let current: Record<string, string> | null = null;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") current = {};
    else if (line === "END:VEVENT") {
      events.push(current!);
      current = null;
    } else if (current) {
      const colon = line.indexOf(":");
      current[line.slice(0, colon)] = line.slice(colon + 1);
    }
  }
  return { lines, events };
}

const ids = (events: { eventID: string }[]) => events.map((event) => event.eventID);

describe("toIcsDateTime", () => {
  it("turns ScrapedDuck's local times into floating times", () => {
    expect(toIcsDateTime("2026-12-19T00:00:00.000")).toBe("20261219T000000");
    expect(toIcsDateTime("2026-12-12T14:00:00")).toBe("20261212T140000");
  });

  it("keeps global times in UTC", () => {
    expect(toIcsDateTime("2026-12-15T21:00:00.000Z")).toBe("20261215T210000Z");
  });

  it("accepts a real leap day", () => {
    expect(toIcsDateTime("2028-02-29T10:00:00.000")).toBe("20280229T100000");
  });

  it.each([
    null,
    undefined,
    "",
    "TBA",
    "2026-12-19",
    "2026-13-40T99:00:00.000",
    // Dates JavaScript would quietly roll over.
    "2027-02-30T10:00:00.000",
    "2026-12-19T24:00:00.000",
    "2026-12-19T10:60:00.000Z",
  ])("rejects %j", (value) => {
    expect(toIcsDateTime(value)).toBeNull();
  });
});

describe("escapeText", () => {
  it("escapes backslashes, semicolons, commas and newlines", () => {
    expect(escapeText("Raids, Eggs; and \\ more\nnext line")).toBe("Raids\\, Eggs\\; and \\\\ more\\nnext line");
  });
});

describe("foldLine", () => {
  const bytes = (line: string) => new TextEncoder().encode(line).length;

  it("leaves short lines alone", () => {
    expect(foldLine("SUMMARY:Clone Special Raid Day")).toEqual(["SUMMARY:Clone Special Raid Day"]);
  });

  it("folds long lines at 75 octets without splitting characters, and unfolds back to the original", () => {
    const line = `DESCRIPTION:${"Pokémon × Spotlight – ".repeat(12)}`;
    const folded = foldLine(line);
    expect(folded.length).toBeGreaterThan(1);
    for (const part of folded) expect(bytes(part)).toBeLessThanOrEqual(75);
    for (const part of folded.slice(1)) expect(part.startsWith(" ")).toBe(true);
    expect(folded.map((part, i) => (i ? part.slice(1) : part)).join("")).toBe(line);
  });
});

describe("eventsForFeed", () => {
  it("keeps the Shadow Dialga raids, a 34-day raid rotation, in the raids feed", async () => {
    expect(ids(eventsForFeed(await live(), "raids.ics"))).toContain("shadow-dialga-in-shadow-raids-december-2026");
  });

  it("leaves out seasons, GO Passes and long research from every feed", async () => {
    const all = ids(eventsForFeed(await live(), "all.ics"));
    expect(all).not.toContain("season-25-daydream-destinations");
    expect(all.some((id) => id.startsWith("go-pass"))).toBe(false);
    expect(all.some((id) => id.includes("adidas"))).toBe(false);
  });

  it("skips an event whose start and end mix global and local time", async () => {
    // Live: Duolingo Timed Research starts at a Z time and ends at a local one.
    expect(ids(eventsForFeed(await live(), "all.ics"))).not.toContain("duolingo-timed-research-2026");
    const mixed = makeEvent({ eventType: "event", start: "2026-12-20T10:00:00.000Z", end: "2026-12-20T17:00:00.000" });
    expect(eventsForFeed([mixed], "all.ics")).toEqual([]);
  });

  it("skips events without dates or that end before they start", () => {
    const events = [
      makeEvent({ start: null, end: null }),
      makeEvent({ start: "2026-12-20T17:00:00.000", end: "2026-12-20T10:00:00.000" }),
    ];
    expect(eventsForFeed(events, "all.ics")).toEqual([]);
  });

  it("filters each feed by event type", async () => {
    const events = await live();
    const typesIn = (feed: string) => new Set(eventsForFeed(events, feed).map((event) => event.eventType));
    expect(typesIn("community-days.ics")).toEqual(new Set(["community-day"]));
    expect(typesIn("spotlight-hours.ics")).toEqual(new Set(["pokemon-spotlight-hour"]));
    expect(typesIn("raids.ics")).toEqual(new Set(["raid-battles", "raid-hour", "raid-day"]));
    expect(typesIn("max-battles.ics")).toEqual(new Set(["max-mondays", "max-battles"]));
    expect(eventsForFeed(events, "all.ics").length).toBeGreaterThan(eventsForFeed(events, "raids.ics").length);
  });
});

describe("buildCalendar", () => {
  it.each(Object.keys(CALENDAR_FEEDS))("builds a well-formed %s from the live feed", async (feed) => {
    const ics = buildCalendar(await live(), feed, NOW);
    const { lines, events } = parse(ics);

    // CRLF only, and every physical line within 75 octets.
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);

    expect(lines[0]).toBe("BEGIN:VCALENDAR");
    expect(lines.at(-1)).toBe("END:VCALENDAR");
    for (const property of ["VERSION:2.0", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"]) expect(lines).toContain(property);
    expect(lines.some((line) => line.startsWith("PRODID:"))).toBe(true);
    expect(lines.filter((l) => l === "BEGIN:VEVENT")).toHaveLength(lines.filter((l) => l === "END:VEVENT").length);

    expect(events.length).toBeGreaterThan(0);
    for (const event of events) {
      expect(event.UID).toMatch(/@professorwillow\.me$/);
      expect(event.DTSTAMP).toBe("20261218T150000Z");
      expect(event.DTSTART).toMatch(/^\d{8}T\d{6}Z?$/);
      // DTEND has the same value type as DTSTART, and comes after it.
      expect(event.DTEND.endsWith("Z")).toBe(event.DTSTART.endsWith("Z"));
      expect(event.DTEND > event.DTSTART).toBe(true);
      expect(event.SUMMARY.length).toBeGreaterThan(0);
    }
  });

  it("writes an event with a stable UID, its times, name and page", async () => {
    const events = await live();
    const { events: parsed } = parse(buildCalendar(events, "raids.ics", NOW));
    const clone = parsed.find((event) => event.UID === "clone-special-raid-day-2026@professorwillow.me")!;
    expect(clone).toMatchObject({
      DTSTART: "20261219T000000",
      DTEND: "20261219T235900",
      SUMMARY: "Clone Special Raid Day",
      URL: "https://professorwillow.me/events/clone-special-raid-day-2026",
      CATEGORIES: "Raid Day",
    });
    expect(clone.DESCRIPTION).toBe("Raid Day\\n\\nDetails: https://professorwillow.me/events/clone-special-raid-day-2026");
  });

  it("keeps global events in UTC", async () => {
    const { events } = parse(buildCalendar(await live(), "all.ics", NOW));
    expect(events.some((event) => event.DTSTART.endsWith("Z"))).toBe(true);
  });

  it("names the calendar after its feed", () => {
    const ics = buildCalendar([], "community-days.ics", NOW);
    expect(ics).toContain("X-WR-CALNAME:ProfessorWillow – Community Days\r\n");
  });

  it("is still a valid, empty calendar when a feed has no events", () => {
    const { lines, events } = parse(buildCalendar([], "max-battles.ics", NOW));
    expect(events).toEqual([]);
    expect(lines[0]).toBe("BEGIN:VCALENDAR");
    expect(lines.at(-1)).toBe("END:VCALENDAR");
  });

  it("escapes commas and semicolons in names", () => {
    const event = makeEvent({ eventID: "a-b", name: "Raids, Eggs; More", heading: "Event", eventType: "event" });
    expect(buildCalendar([event], "all.ics", NOW)).toContain("SUMMARY:Raids\\, Eggs\\; More\r\n");
  });
});

describe("calendarUrl", () => {
  it("is the feed's https address on the production site", () => {
    expect(calendarUrl("raids.ics")).toBe("https://professorwillow.me/calendar/raids.ics");
  });
});
