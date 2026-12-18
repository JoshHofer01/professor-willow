// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  dexFromImageUrl,
  dexNeighbours,
  findPokemonByDexNr,
  findPokemonById,
  isPokemonSlug,
  pokedex,
  pokedexHrefForName,
  pokemonHref,
  resolveSpecies,
} from "./pokedex";

describe("pokemonHref", () => {
  it("lowercases the API id", () => {
    expect(pokemonHref("MR_MIME")).toBe("/pokemon/mr_mime");
  });

  it("gives every Pokédex entry a URL its own slug check accepts", () => {
    for (const pokemon of pokedex) {
      const slug = pokemonHref(pokemon.id).replace("/pokemon/", "");
      expect(isPokemonSlug(slug), pokemon.name).toBe(true);
    }
  });
});

describe("isPokemonSlug", () => {
  it.each(["bulbasaur", "mr_mime", "porygon2", "MR_MIME"])("accepts %j", (slug) => {
    expect(isPokemonSlug(slug)).toBe(true);
  });

  it.each(["", "mr. mime", "ho-oh", "farfetch'd", "../etc", "nidoran♀", "a/b"])(
    "rejects %j",
    (slug) => {
      expect(isPokemonSlug(slug)).toBe(false);
    },
  );
});

describe("lookups", () => {
  it("finds a Pokémon by API id, case-insensitively", () => {
    expect(findPokemonById("mr_mime")?.name).toBe("Mr. Mime");
    expect(findPokemonById("HO_OH")?.dexNr).toBe(250);
  });

  it("finds a Pokémon by dex number", () => {
    expect(findPokemonByDexNr(25)?.id).toBe("PIKACHU");
  });

  it("returns undefined for unknown Pokémon", () => {
    expect(findPokemonById("MISSINGNO")).toBeUndefined();
    expect(findPokemonByDexNr(902)).toBeUndefined();
  });
});

describe("pokedexHrefForName", () => {
  it("links a name the index knows to its own page", () => {
    expect(pokedexHrefForName("Bulbasaur")).toBe("/pokemon/bulbasaur");
    expect(pokedexHrefForName("Mr. Mime")).toBe("/pokemon/mr_mime");
    expect(pokedexHrefForName("Nidoran♀")).toBe("/pokemon/nidoran_female");
  });

  it("accepts LeekDuck's curly apostrophes", () => {
    expect(pokedexHrefForName("Farfetch’d")).toBe("/pokemon/farfetchd");
  });

  it("links regional and variant forms to their species' page", () => {
    expect(pokedexHrefForName("Alolan Grimer")).toBe("/pokemon/grimer");
    expect(pokedexHrefForName("Galarian Corsola")).toBe("/pokemon/corsola");
    expect(pokedexHrefForName("Hisuian Sneasel")).toBe("/pokemon/sneasel");
    expect(pokedexHrefForName("Indeedee (Male)")).toBe("/pokemon/indeedee");
    expect(pokedexHrefForName("Basculin (White Striped)")).toBe("/pokemon/basculin");
  });

  it("links costumed Pokémon to their species' page", () => {
    expect(pokedexHrefForName("Zubat wearing a top hat")).toBe("/pokemon/zubat");
    expect(pokedexHrefForName("Piplup wearing a Halloween Mischief costume")).toBe("/pokemon/piplup");
  });

  it("has no link for Pokémon the index doesn't know", () => {
    expect(pokedexHrefForName("Missingno")).toBeNull();
    expect(pokedexHrefForName("Alolan Missingno")).toBeNull();
  });
});

// Real LeekDuck image URLs from the live feeds (18 Dec 2026), one per naming scheme.
const ICON = "https://cdn.leekduck.com/assets/img/pokemon_icons/pokemon_icon_327_00.png";
const CAPTURE = "https://cdn.leekduck.com/assets/img/pokemon_icons/poke_capture_0774_011_uk_n_00000000_f_n.png";
const PM = "https://cdn.leekduck.com/assets/img/pokemon_icons_crop/pm702.cWINTER_2024.icon.png";

describe("dexFromImageUrl", () => {
  it("reads the dex number from each of LeekDuck's naming schemes", () => {
    expect(dexFromImageUrl(ICON)).toBe(327);
    expect(dexFromImageUrl(CAPTURE)).toBe(774);
    expect(dexFromImageUrl(PM)).toBe(702);
    expect(dexFromImageUrl("https://cdn.leekduck.com/assets/img/pokemon_icons/pm870.fMEGA.icon.png")).toBe(870);
  });

  it("reads pokemon-go-api's form art too", () => {
    expect(
      dexFromImageUrl("https://raw.githubusercontent.com/pokemon-go-api/assets/main/Pokemon/pm6.fMEGA_X.icon.png"),
    ).toBe(6);
  });

  it.each([
    null,
    undefined,
    "",
    "https://cdn.leekduck.com/assets/img/pokemon_icons/Mega%20Skarmory.png",
    "https://example.test/pokemon_icon_000_00.png",
    "https://example.test/apm25.png",
  ])("has no dex number for %j", (url) => {
    expect(dexFromImageUrl(url)).toBeNull();
  });
});

describe("resolveSpecies", () => {
  const resolve = (name: string, image?: string) => {
    const result = resolveSpecies(name, image);
    return result && { name: result.pokemon.name, match: result.match };
  };

  it("matches names, forms and costumes first, as findSpecies does", () => {
    expect(resolve("Bulbasaur")).toEqual({ name: "Bulbasaur", match: "exact" });
    expect(resolve("Alolan Grimer")).toEqual({ name: "Grimer", match: "form" });
    expect(resolve("Zubat wearing a top hat")).toEqual({ name: "Zubat", match: "costume" });
  });

  it("keeps exact names ahead of looser matches", () => {
    expect(resolve("Mr. Mime")).toEqual({ name: "Mr. Mime", match: "exact" });
    expect(resolve("Mime Jr.")).toEqual({ name: "Mime Jr.", match: "exact" });
    expect(resolve("Galarian Mr. Mime")).toEqual({ name: "Mr. Mime", match: "form" });
    expect(resolve("Tapu Koko")).toEqual({ name: "Tapu Koko", match: "exact" });
    // An image of something else never overrides a name the index knows.
    expect(resolve("Bulbasaur", ICON)).toEqual({ name: "Bulbasaur", match: "exact" });
  });

  it("falls back to the dex number in the feed's image", () => {
    expect(resolve("Spinda 6", ICON)).toEqual({ name: "Spinda", match: "image" });
    expect(resolve("Holiday Attire Dedenne", PM)).toEqual({ name: "Dedenne", match: "image" });
    expect(resolve("Unown A", "https://cdn.leekduck.com/assets/img/pokemon_icons/pokemon_icon_201_11.png")).toEqual({
      name: "Unown",
      match: "image",
    });
  });

  it("then drops leading words until a name matches", () => {
    expect(resolve("Winter Attire Tangela")).toEqual({ name: "Tangela", match: "prefix" });
    expect(resolve("Winter Attire Paldean Wooper")).toEqual({ name: "Wooper", match: "prefix" });
    expect(resolve("Armored Mewtwo")).toEqual({ name: "Mewtwo", match: "prefix" });
    // Its image URL has no dex number, so only the prefix rule finds it.
    expect(
      resolve("Mega Skarmory", "https://cdn.leekduck.com/assets/img/pokemon_icons/Mega%20Skarmory.png"),
    ).toEqual({ name: "Skarmory", match: "prefix" });
  });

  it("ignores an image dex number the index doesn't know", () => {
    expect(resolve("Missingno", "https://example.test/pokemon_icon_9999_00.png")).toBeNull();
  });

  it.each(["Pokémon", "Shiny Pokémon", "", "Unown A", "Missingno", "Alolan Missingno"])(
    "doesn't match %j without an image",
    (name) => {
      expect(resolveSpecies(name)).toBeNull();
    },
  );
});

describe("pokedexHrefForName with an image", () => {
  it("links names only the image identifies", () => {
    expect(pokedexHrefForName("Spinda 6", ICON)).toBe("/pokemon/spinda");
    expect(pokedexHrefForName("Holiday Attire Dedenne", PM)).toBe("/pokemon/dedenne");
  });

  it("still has no link when neither identifies the Pokémon", () => {
    expect(pokedexHrefForName("Missingno", "https://example.test/missingno.png")).toBeNull();
  });
});

describe("dexNeighbours", () => {
  const names = (dexNr: number) => {
    const { previous, next } = dexNeighbours(dexNr);
    return [previous?.name ?? null, next?.name ?? null];
  };

  it("finds the Pokémon either side", () => {
    expect(names(6)).toEqual(["Charmeleon", "Squirtle"]);
  });

  it("has no previous Pokémon before #1", () => {
    expect(names(1)).toEqual([null, "Ivysaur"]);
  });

  it("has no next Pokémon after the last one", () => {
    const last = pokedex[pokedex.length - 1];
    expect(dexNeighbours(last.dexNr).next).toBeNull();
  });

  it("skips numbers the index has no entry for: #901 ↔ #903", () => {
    expect(findPokemonByDexNr(902)).toBeUndefined();
    expect(dexNeighbours(901).next?.id).toBe("SNEASLER");
    expect(dexNeighbours(903).previous?.id).toBe("URSALUNA");
  });
});
