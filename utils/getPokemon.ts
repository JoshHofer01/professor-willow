import { PokemonData } from "@/interfaces/interfaces";
import { fetchJsonResult } from "./fetchJson";
import { getPkmnImgUrl } from "./getPkmnImgUrl";
import { isPokemonSlug } from "./pokedex";

const POKEDEX_API = "https://pokemon-go-api.github.io/pokemon-go-api/api/pokedex";

/**
 * Looks up a Pokémon by its URL slug (lowercase API id, e.g. `mr_mime`).
 *
 * Resolves to `null` when the API has no such Pokémon (a 404), so the page
 * can 404 too. Any other failure throws: during revalidation Next.js then
 * keeps serving the last good page instead of replacing it with a 404.
 */
export async function getPokemonByName(pokemonName: string) {
  if (!isPokemonSlug(pokemonName)) return null;

  const result = await fetchJsonResult<PokemonData>(
    `${POKEDEX_API}/name/${pokemonName.toUpperCase()}.json`,
    // Pokédex data changes with game updates, not by the minute.
    { source: "getPokemonByName", revalidate: 86_400 },
  );
  if (!result.ok) {
    if (result.status === 404) return null;
    throw new Error("Pokédex API unavailable");
  }

  return { pokemon: fixAssets(result.data) };
}

function fixAssets(pokemonData: PokemonData): PokemonData {
  const fallbackAsset = "/QuestionMark.png";
  if (pokemonData.assets !== null) {
    return {
      ...pokemonData,
      assets: {
        image: getPkmnImgUrl(pokemonData.dexNr),
        shinyImage: getPkmnImgUrl(pokemonData.dexNr, true),
      }
    };
  }

  return {
    ...pokemonData,
    assets: {
      image: fallbackAsset,
      shinyImage: fallbackAsset,
    }
  };
}
