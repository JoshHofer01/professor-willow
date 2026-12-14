import { GameEvent, RaidPokemon } from "@/interfaces/interfaces";
import { classifyEvents } from "./classifyEvents";

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function sameLocalDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  );
}

const byStart = (a: GameEvent, b: GameEvent) =>
  new Date(a.start).getTime() - new Date(b.start).getTime();

/**
 * The next seven days from today, in the viewer's time zone, each with the
 * events starting that day, earliest first.
 */
export function eventsByDay(events: GameEvent[], now: Date) {
  const today = startOfLocalDay(now);
  // Classified so each event has a status, which its popout's countdown needs.
  const { liveEvents, upcomingEvents, completedEvents } = classifyEvents(events, now);
  const dated = [...liveEvents, ...upcomingEvents, ...completedEvents];
  return Array.from({ length: 7 }, (_, i) => {
    // Built from date parts, not +24h, so DST changes don't skip a day.
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    return {
      day,
      events: dated.filter((event) => sameLocalDay(new Date(event.start), day)).sort(byStart),
    };
  });
}

/** "Today", "Tomorrow" or e.g. "Wed 17". */
export function dayLabel(day: Date, now: Date) {
  const diff = Math.round((startOfLocalDay(day).getTime() - startOfLocalDay(now).getTime()) / DAY_MS);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return `${day.toLocaleDateString("en-US", { weekday: "short" })} ${day.getDate()}`;
}

/** The Spotlight Hour on now, or else the next one. `null` if none is scheduled. */
export function nextSpotlight(events: GameEvent[], now: Date) {
  const upcoming = events
    .filter(
      (event) =>
        event.eventType === "pokemon-spotlight-hour" &&
        event.extraData?.spotlight &&
        new Date(event.end) > now,
    )
    .sort(byStart);
  const next = upcoming[0];
  if (!next) return null;
  const live = new Date(next.start) <= now;
  // The popout's countdown reads the status.
  const event: GameEvent = { ...next, status: live ? "live" : "upcoming" };
  return { event, live };
}

/** Promo codes from events that haven't ended, each code once. */
export function activePromoCodes(events: GameEvent[], now: Date) {
  const codes = new Map<string, GameEvent>();
  for (const event of events) {
    if (event.end && new Date(event.end) <= now) continue;
    for (const code of event.extraData?.promocodes ?? []) {
      const trimmed = typeof code === "string" ? code.trim() : "";
      if (trimmed && !codes.has(trimmed)) codes.set(trimmed, event);
    }
  }
  return [...codes.entries()].map(([code, event]) => ({ code, event }));
}

export interface HundoRow {
  key: string;
  /** API id, e.g. "LATIAS", for the Pokédex link. */
  id: string;
  name: string;
  image: string;
  /** Level 20 catch CP at 100% IV. */
  cp: number;
  /** Level 25 (weather-boosted) catch CP at 100% IV. */
  boostedCp: number;
}

/**
 * The perfect-IV catch CPs for raid bosses: the top of each CP range.
 * Bosses without ranges are left out.
 */
export function hundoRows(bosses: RaidPokemon[], keyOf: (boss: RaidPokemon) => string): HundoRow[] {
  const seen = new Set<string>();
  return bosses.flatMap((boss) => {
    const key = keyOf(boss);
    const cp = boss.cpRange?.[1];
    const boostedCp = boss.cpRangeBoost?.[1];
    if (seen.has(key) || typeof cp !== "number" || typeof boostedCp !== "number") return [];
    seen.add(key);
    return [{ key, id: boss.id, name: boss.names.English, image: boss.assets.image, cp, boostedCp }];
  });
}
