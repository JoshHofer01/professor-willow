import { RocketLineup, RocketPokemon } from "@/interfaces/interfaces";
import { fetchJson } from "./fetchJson";

export const ROCKET_URL =
  "https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/rocketLineups.json";

/** The Pokémon a member's line-up can leave behind to catch, from any slot. */
export function encounters(lineup: RocketLineup): RocketPokemon[] {
  return [...lineup.firstPokemon, ...lineup.secondPokemon, ...lineup.thirdPokemon].filter(
    (pokemon) => pokemon.isEncounter,
  );
}

/**
 * Team GO Rocket line-ups from ScrapedDuck, split into the boss and leaders
 * and the grunts. `null` during an outage.
 */
export async function getRocketLineups() {
  const lineups = await fetchJson<RocketLineup[]>(ROCKET_URL, {
    source: "getRocketLineups",
    revalidate: 600,
  });
  if (!Array.isArray(lineups)) return null;

  const valid = lineups
    .filter((lineup) => lineup && typeof lineup.name === "string")
    .map((lineup) => ({
      ...lineup,
      firstPokemon: lineup.firstPokemon ?? [],
      secondPokemon: lineup.secondPokemon ?? [],
      thirdPokemon: lineup.thirdPokemon ?? [],
    }));
  const isGrunt = (lineup: RocketLineup) => /grunt/i.test(lineup.title);
  return {
    leaders: valid.filter((lineup) => !isGrunt(lineup)),
    grunts: valid.filter(isGrunt),
  };
}
