import { AvailabilitySources, joinEventFeeds } from "./availability";
import { getEggs } from "./getEggs";
import { fetchEvents } from "./getEvents";
import { getMaxBattles, getRaids } from "./getRaids";
import { getResearch } from "./getResearch";
import { getRocketLineups } from "./getRocketLineups";
import { getLeakDuckEvents } from "./leakDuck";

/**
 * Every feed "Where to get it" reads, fetched in parallel. Each is `null`
 * when it's down, so one outage only empties its own part of the list.
 */
export async function getAvailabilitySources(): Promise<AvailabilitySources> {
  const [raids, maxBattles, eggs, research, rocket, events, leakDuck] = await Promise.all([
    getRaids(),
    getMaxBattles(),
    getEggs(),
    getResearch(),
    getRocketLineups(),
    fetchEvents(),
    getLeakDuckEvents(),
  ]);
  return { raids, maxBattles, eggs, research, rocket, events: joinEventFeeds(events, leakDuck) };
}
