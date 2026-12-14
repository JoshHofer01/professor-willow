import { ShiniesProps } from "@/interfaces/interfaces";
import { getPkmnImgUrl } from "./getPkmnImgUrl";
import { findPokemonByDexNr, pokemonHref } from "./pokedex";
import { weServTransformURL } from "./weServTransform";

/**
 * A boost window's start, to the minute, for ids and de-duplication.
 *
 * Sources format the same time differently ("…T14:00:00" and
 * "…T14:00:00.000"), so seconds are dropped. A trailing `Z` is kept: a UTC
 * time and a viewer-local time are different windows.
 */
export function windowKey(date: string) {
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?(Z)?$/.exec(date);
  return match ? `${match[1]}${match[2] ?? ""}` : date;
}

/**
 * LeekDuck's shiny icon for a regular one, from its two naming schemes:
 * `pokemon_icon_050_61.png` → `pokemon_icon_050_61_shiny.png` and
 * `pm810.icon.png` → `pm810.s.icon.png`. Other URLs are returned unchanged.
 */
export function toShinyIconUrl(url: string) {
  if (/_shiny\.png$|\.s\.icon\.png$/.test(url)) return url;
  // Only the numeric form (dex_form[_costume]); placeholder art has no shiny copy.
  if (/\/pokemon_icon_\d+_\d+(?:_\d+)?\.png$/.test(url)) return url.replace(/\.png$/, "_shiny.png");
  if (/\/pm[^/]+\.icon\.png$/.test(url)) return url.replace(/\.icon\.png$/, ".s.icon.png");
  return url;
}

/** A tile for a Pokémon in the local index, using its shiny sprite. */
export function shinyFromDex(
  dexNr: number,
  name: string,
  startDate: string,
  endDate: string,
  eventName?: string,
): ShiniesProps {
  const pokemon = findPokemonByDexNr(dexNr);
  return {
    id: `${dexNr}-${windowKey(startDate)}`,
    name,
    image: weServTransformURL(getPkmnImgUrl(dexNr, true), "pokedexImage"),
    href: pokemon ? pokemonHref(pokemon.id) : null,
    startDate,
    endDate,
    eventName,
  };
}

/** A tile for a Pokémon the index doesn't know (e.g. a form), from a source image. */
export function shinyFromImage(
  name: string,
  image: string,
  startDate: string,
  endDate: string,
  eventName?: string,
): ShiniesProps {
  return {
    id: `${name}-${windowKey(startDate)}`,
    name,
    image: weServTransformURL(image, "pokedexImage"),
    href: null,
    startDate,
    endDate,
    eventName,
  };
}
