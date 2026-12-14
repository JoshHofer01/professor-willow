import { describe, expect, it } from "vitest";
import raidFixture from "@/test/fixtures/raidboss.json";
import { makeEvent } from "@/test/fixtures/events";
import { RaidPokemon } from "@/interfaces/interfaces";
import { activePromoCodes, dayLabel, eventsByDay, hundoRows, nextSpotlight } from "./dashboardWidgets";

// Tests run with TZ=UTC (vitest.config), so naive times are UTC here.
const NOW = new Date("2026-12-14T15:30:00");

describe("eventsByDay", () => {
  it("covers today and the next six days", () => {
    const days = eventsByDay([], NOW);
    expect(days).toHaveLength(7);
    expect(days[0].day.toDateString()).toBe(new Date("2026-12-14T00:00:00").toDateString());
    expect(days[6].day.toDateString()).toBe(new Date("2026-12-20T00:00:00").toDateString());
  });

  it("puts each event on the day it starts, earliest first", () => {
    const later = makeEvent({ name: "Raid Hour", start: "2026-12-16T18:00:00", end: "2026-12-16T19:00:00" });
    const earlier = makeEvent({ name: "Raids", start: "2026-12-16T06:00:00", end: "2026-12-22T22:00:00" });
    const today = makeEvent({ name: "Max Monday", start: "2026-12-14T18:00:00", end: "2026-12-14T19:00:00" });
    const days = eventsByDay([later, today, earlier], NOW);

    expect(days[0].events.map((e) => e.name)).toEqual(["Max Monday"]);
    expect(days[0].events[0].status).toBe("upcoming");
    expect(days[2].events.map((e) => e.name)).toEqual(["Raids", "Raid Hour"]);
    expect(days[1].events).toEqual([]);
  });

  it("marks events that already started today as live or ended", () => {
    const live = makeEvent({ name: "Live", start: "2026-12-14T10:00:00", end: "2026-12-14T20:00:00" });
    const ended = makeEvent({ name: "Ended", start: "2026-12-14T09:00:00", end: "2026-12-14T10:00:00" });
    const today = eventsByDay([live, ended], NOW)[0].events;
    expect(today.map((e) => [e.name, e.status])).toEqual([
      ["Ended", "completed"],
      ["Live", "live"],
    ]);
  });

  it("leaves out events outside the week, already started, or without dates", () => {
    const events = [
      makeEvent({ name: "Started", start: "2026-12-10T10:00:00" }),
      makeEvent({ name: "Next month", start: "2027-01-10T10:00:00" }),
      makeEvent({ name: "Day 8", start: "2026-12-21T00:00:00" }),
      makeEvent({ name: "No date", start: null }),
      makeEvent({ name: "Bad date", start: "soon" }),
    ];
    expect(eventsByDay(events, NOW).flatMap((d) => d.events)).toEqual([]);
  });

  it("includes events late on the last day", () => {
    const lastDay = makeEvent({ name: "Late", start: "2026-12-20T23:59:00" });
    expect(eventsByDay([lastDay], NOW)[6].events.map((e) => e.name)).toEqual(["Late"]);
  });
});

describe("dayLabel", () => {
  it("names today and tomorrow, then weekday and date", () => {
    const days = eventsByDay([], NOW).map((d) => dayLabel(d.day, NOW));
    expect(days).toEqual(["Today", "Tomorrow", "Wed 16", "Thu 17", "Fri 18", "Sat 19", "Sun 20"]);
  });
});

describe("nextSpotlight", () => {
  const spotlight = (name: string, start: string, end: string) =>
    makeEvent({
      name: `${name} Spotlight Hour`,
      eventType: "pokemon-spotlight-hour",
      start,
      end,
      extraData: { spotlight: { name, image: `${name}.png`, canBeShiny: true, bonus: "2× Catch XP" } },
    });

  it("picks the soonest upcoming Spotlight Hour", () => {
    const result = nextSpotlight(
      [
        spotlight("Delibird", "2026-12-24T18:00:00", "2026-12-24T19:00:00"),
        spotlight("Bergmite", "2026-12-17T18:00:00", "2026-12-17T19:00:00"),
      ],
      NOW,
    );
    expect(result?.event.name).toBe("Bergmite Spotlight Hour");
    expect(result?.live).toBe(false);
    expect(result?.event.status).toBe("upcoming");
  });

  it("prefers one that's on right now", () => {
    const live = spotlight("Pikachu", "2026-12-14T15:00:00", "2026-12-14T16:00:00");
    const result = nextSpotlight([spotlight("Bergmite", "2026-12-17T18:00:00", "2026-12-17T19:00:00"), live], NOW);
    expect(result).toEqual({ event: { ...live, status: "live" }, live: true });
  });

  it("skips finished ones, other event types and ones without details", () => {
    const events = [
      spotlight("Old", "2026-12-10T18:00:00", "2026-12-10T19:00:00"),
      makeEvent({ eventType: "raid-hour", start: "2026-12-16T18:00:00", end: "2026-12-16T19:00:00" }),
      makeEvent({ eventType: "pokemon-spotlight-hour", start: "2026-12-16T18:00:00", end: "2026-12-16T19:00:00" }),
    ];
    expect(nextSpotlight(events, NOW)).toBeNull();
  });
});

describe("activePromoCodes", () => {
  it("lists codes from events that haven't ended, once each", () => {
    const adidas = makeEvent({ name: "adidas", end: "2026-12-31T00:00:00", extraData: { promocodes: ["ADIDASxPOKEMON"] } });
    const dupe = makeEvent({ name: "dupe", end: "2027-01-31T00:00:00", extraData: { promocodes: [" ADIDASxPOKEMON "] } });
    const ended = makeEvent({ name: "old", end: "2026-12-01T00:00:00", extraData: { promocodes: ["OLDCODE"] } });
    const codes = activePromoCodes([adidas, dupe, ended], NOW);
    expect(codes).toEqual([{ code: "ADIDASxPOKEMON", event: adidas }]);
  });

  it("ignores blank or non-string codes", () => {
    const event = makeEvent({ end: "2026-12-31T00:00:00", extraData: { promocodes: ["", "  ", 42 as never, "REAL"] } });
    expect(activePromoCodes([event], NOW).map((c) => c.code)).toEqual(["REAL"]);
  });
});

describe("hundoRows", () => {
  const bosses = raidFixture.currentList.lvl5 as unknown as RaidPokemon[];

  it("uses the top of each CP range as the perfect-IV CP", () => {
    const [first] = hundoRows(bosses, (b) => b.id);
    expect(first).toMatchObject({
      name: bosses[0].names.English,
      cp: bosses[0].cpRange[1],
      boostedCp: bosses[0].cpRangeBoost[1],
    });
  });

  it("lists each boss once", () => {
    const rows = hundoRows([...bosses, ...bosses], (b) => b.id);
    expect(rows).toHaveLength(new Set(bosses.map((b) => b.id)).size);
  });

  it("leaves out bosses without CP ranges", () => {
    const broken = { ...bosses[0], id: "BROKEN", cpRange: undefined } as unknown as RaidPokemon;
    expect(hundoRows([broken], (b) => b.id)).toEqual([]);
  });
});
