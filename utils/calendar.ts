import { GameEvent } from "@/interfaces/interfaces";
import { SITE_URL } from "./site";

export interface CalendarFeed {
  title: string;
  description: string;
  /** Whether an event of this ScrapedDuck type (first word, e.g. "community-day") belongs in the feed. */
  matches: (eventType: string) => boolean;
}

const oneOf = (types: string[]) => (eventType: string) => types.includes(eventType);

/** The subscribable feeds, by file name, in the order the site lists them. */
export const CALENDAR_FEEDS: Record<string, CalendarFeed> = {
  "all.ics": {
    title: "All events",
    description: "Every Pokémon GO event, from Community Days to raid hours.",
    matches: () => true,
  },
  "community-days.ics": {
    title: "Community Days",
    description: "Each month's Community Day and Community Day Classic.",
    matches: (eventType) => eventType.startsWith("community-day"),
  },
  "spotlight-hours.ics": {
    title: "Spotlight Hours",
    description: "The weekly Pokémon Spotlight Hour.",
    matches: oneOf(["pokemon-spotlight-hour"]),
  },
  "raids.ics": {
    title: "Raids",
    description: "Raid Days, Raid Hours, raid rotations and Elite Raids.",
    matches: oneOf(["raid-day", "raid-hour", "raid-battles", "raid-weekend", "elite-raids"]),
  },
  "max-battles.ics": {
    title: "Max Battles",
    description: "Max Mondays and Max Battle events.",
    matches: oneOf(["max-mondays", "max-battles"]),
  },
};

/** Months-long events that would sit across every day of a calendar. */
const LONG_RUNNING = new Set(["season", "go-pass", "research", "timed-research", "special-research"]);

/** The https address of a feed, e.g. https://professorwillow.me/calendar/raids.ics. */
export function calendarUrl(feed: string) {
  return `${SITE_URL}/calendar/${feed}`;
}

/**
 * A ScrapedDuck time as an iCalendar DATE-TIME. Offset-less times become
 * floating times ("20261219T000000"), shown at that clock time in each
 * subscriber's own time zone, as Pokémon GO's local events are. `Z` times
 * stay global ("20261215T210000Z"). `null` for anything else.
 */
export function toIcsDateTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z)?$/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute, second = "00", utc = ""] = match;
  // JavaScript rolls impossible dates over (30 Feb → 2 Mar), so check each part survives.
  const date = new Date(Date.UTC(+year, +month - 1, +day, +hour, +minute, +second));
  const exact =
    date.getUTCFullYear() === +year &&
    date.getUTCMonth() === +month - 1 &&
    date.getUTCDate() === +day &&
    date.getUTCHours() === +hour &&
    date.getUTCMinutes() === +minute &&
    date.getUTCSeconds() === +second;
  return exact ? `${year}${month}${day}T${hour}${minute}${second}${utc}` : null;
}

function utcStamp(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Escapes an iCalendar TEXT value (RFC 5545 §3.3.11). */
export function escapeText(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

const encoder = new TextEncoder();

/**
 * Folds a content line into lines of at most 75 octets (RFC 5545 §3.1),
 * continuations starting with a space, never splitting a character.
 */
export function foldLine(line: string): string[] {
  const lines: string[] = [];
  let current = "";
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    // A continuation's leading space counts towards its 75 octets.
    const limit = lines.length === 0 ? 75 : 74;
    if (bytes + size > limit) {
      lines.push(lines.length === 0 ? current : ` ${current}`);
      current = "";
      bytes = 0;
    }
    current += char;
    bytes += size;
  }
  lines.push(lines.length === 0 ? current : ` ${current}`);
  return lines;
}

/** The events a feed lists: matching, with valid dates of one kind, and not months long. */
export function eventsForFeed(events: GameEvent[], feed: string): (GameEvent & { dtStart: string; dtEnd: string })[] {
  const { matches } = CALENDAR_FEEDS[feed];
  return events.flatMap((event) => {
    if (LONG_RUNNING.has(event.eventType) || !matches(event.eventType)) return [];
    const dtStart = toIcsDateTime(event.start);
    const dtEnd = toIcsDateTime(event.end);
    if (!dtStart || !dtEnd) return [];
    // DTSTART and DTEND must both be floating or both be UTC (RFC 5545 §3.8.2.2).
    if (dtStart.endsWith("Z") !== dtEnd.endsWith("Z") || dtEnd <= dtStart) return [];
    return [{ ...event, dtStart, dtEnd }];
  });
}

/** A whole iCalendar feed (RFC 5545), CRLF line endings, folded. */
export function buildCalendar(events: GameEvent[], feed: string, now: Date): string {
  const { title, description } = CALENDAR_FEEDS[feed];
  const stamp = utcStamp(now);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ProfessorWillow//Pokemon GO events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(`ProfessorWillow – ${title}`)}`,
    `X-WR-CALDESC:${escapeText(description)}`,
    "REFRESH-INTERVAL;VALUE=DURATION:PT6H",
    "X-PUBLISHED-TTL:PT6H",
  ];

  for (const event of eventsForFeed(events, feed)) {
    const page = `${SITE_URL}/events/${encodeURIComponent(event.eventID)}`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.eventID}@professorwillow.me`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${event.dtStart}`,
      `DTEND:${event.dtEnd}`,
      `SUMMARY:${escapeText(event.name)}`,
      `DESCRIPTION:${escapeText(`${event.heading}\n\nDetails: ${page}`)}`,
      `URL:${page}`,
      `CATEGORIES:${escapeText(event.heading)}`,
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return `${lines.flatMap(foldLine).join("\r\n")}\r\n`;
}
