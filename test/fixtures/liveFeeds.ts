import { json, mockFetch } from "@/test/mockFetch";
import { makeEvent } from "@/test/fixtures/events";
import type { LeakDuckEvent } from "@/interfaces/interfaces";
import { EGGS_URL } from "@/utils/getEggs";
import { RELEASED_SHINIES_URL } from "@/utils/getReleasedShinies";
import { RESEARCH_URL } from "@/utils/getResearch";
import { ROCKET_URL } from "@/utils/getRocketLineups";
import { LEAK_DUCK_EVENTS_URL } from "@/utils/leakDuck";
import leakDuckFixture from "./leakduck-events.json";
import liveEggs from "./live/eggs.json";
import liveRaids from "./live/raidboss.json";
import liveResearch from "./live/research.json";
import liveRocket from "./live/rocketLineups.json";
import liveShinies from "./live/shiny_pokemon.json";
import maxBattlesFixture from "./maxbattles.json";

export const RAIDS_URL = "https://pokemon-go-api.github.io/pokemon-go-api/api/raidboss.json";
export const MAX_BATTLES_URL = "https://pokemon-go-api.github.io/pokemon-go-api/api/maxbattles.json";
export const EVENTS_URL = "https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/events.json";

export const leakEvents = Object.values(leakDuckFixture).flat() as LeakDuckEvent[];

/** ScrapedDuck's copy of each leak-duck fixture event: the same LeekDuck page, ScrapedDuck's times. */
export const scrapedEvents = leakEvents.map((event) =>
  makeEvent({
    eventID: event.article_url.split("/").filter(Boolean).pop(),
    name: event.title,
    link: event.article_url,
    start: typeof event.start_time === "string" ? event.start_time : new Date(event.start_time * 1000).toISOString(),
    end: typeof event.end_time === "string" ? event.end_time : new Date(event.end_time * 1000).toISOString(),
  }),
);

type Routes = Parameters<typeof mockFetch>[0];

/**
 * Every feed the Pokédex hub reads: the live copies from 18 Dec 2026
 * (eggs, research, Rocket, raids, released shinies) and the existing
 * fixtures (Max Battles, events). Pass overrides to take a feed down.
 */
export function liveFeeds(overrides: Routes = {}): Routes {
  return {
    [RAIDS_URL]: json(liveRaids),
    [MAX_BATTLES_URL]: json(maxBattlesFixture),
    [EGGS_URL]: json(liveEggs),
    [RESEARCH_URL]: json(liveResearch),
    [RELEASED_SHINIES_URL]: json(liveShinies),
    [ROCKET_URL]: json(liveRocket),
    [EVENTS_URL]: json(scrapedEvents),
    [LEAK_DUCK_EVENTS_URL]: json(leakDuckFixture),
    ...overrides,
  };
}
