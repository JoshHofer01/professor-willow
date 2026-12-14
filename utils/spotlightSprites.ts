import { GameEvent, SpotlightPokemon } from "@/interfaces/interfaces";
import { getPkmnImgUrl } from "./getPkmnImgUrl";
import { findPokemonByName } from "./pokedex";

function withSprite<T extends SpotlightPokemon>(pokemon: T): T {
  const indexed = findPokemonByName(pokemon.name);
  return indexed ? { ...pokemon, image: getPkmnImgUrl(indexed.dexNr) } : pokemon;
}

/**
 * Spotlight Hour events with the site's own sprites (as raid bosses use)
 * for Pokémon in the index; LeekDuck's icons are small with wide margins.
 * Runs on the server, so the index isn't sent to the browser.
 */
export function withSpotlightSprites(events: GameEvent[]): GameEvent[] {
  return events.map((event) => {
    const spotlight = event.extraData?.spotlight;
    if (!spotlight) return event;
    return {
      ...event,
      extraData: {
        ...event.extraData,
        spotlight: { ...withSprite(spotlight), list: spotlight.list?.map(withSprite) },
      },
    };
  });
}
