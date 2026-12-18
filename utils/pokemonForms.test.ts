// @vitest-environment node
import { describe, expect, it } from "vitest";
import bulbasaur from "@/test/fixtures/pokemon-bulbasaur.json";
import charizard from "@/test/fixtures/pokemon-charizard.json";
import { PokemonData, Stats } from "@/interfaces/interfaces";
import { distinctForms, distinctTypings, formName, typeNames } from "./pokemonForms";

const type = (name: string) => ({ type: `POKEMON_TYPE_${name.toUpperCase()}`, names: { English: name } });

/** Stats, types and form ids copied from the live pokemon-go-api records (18 Dec 2026). */
function record(
  id: string,
  name: string,
  stats: Stats,
  types: string[],
  regionForms: Record<string, { name: string; stats: Stats; types: string[] }> = {},
) {
  const typed = (t: string[]) => ({ primaryType: type(t[0]), secondaryType: t[1] ? type(t[1]) : null });
  return {
    id,
    formId: id,
    names: { English: name },
    stats,
    ...typed(types),
    regionForms: Object.fromEntries(
      Object.entries(regionForms).map(([key, form]) => [
        key,
        { id, formId: key, names: { English: form.name }, stats: form.stats, ...typed(form.types) },
      ]),
    ),
  } as unknown as PokemonData;
}

const hoOh = record("HO_OH", "Ho-Oh", { attack: 239, defense: 244, stamina: 214 }, ["Fire", "Flying"], {
  HO_OH_S: { name: "Ho-Oh", stats: { attack: 239, defense: 244, stamina: 214 }, types: ["Fire", "Flying"] },
});
const dialga = record("DIALGA", "Dialga", { attack: 275, defense: 211, stamina: 205 }, ["Steel", "Dragon"], {
  DIALGA_ORIGIN: {
    name: "Dialga (Origin Forme)",
    stats: { attack: 270, defense: 225, stamina: 205 },
    types: ["Steel", "Dragon"],
  },
});
const golem = record("GOLEM", "Golem", { attack: 211, defense: 198, stamina: 190 }, ["Rock", "Ground"], {
  GOLEM_ALOLA: { name: "Alolan Golem", stats: { attack: 211, defense: 198, stamina: 190 }, types: ["Rock", "Electric"] },
});
const growlithe = record("GROWLITHE", "Growlithe", { attack: 136, defense: 93, stamina: 146 }, ["Fire"], {
  GROWLITHE_HISUIAN: { name: "Hisuian Growlithe", stats: { attack: 142, defense: 92, stamina: 155 }, types: ["Fire", "Rock"] },
});

const names = (pokemon: PokemonData) => distinctForms(pokemon).map((form) => form.name);

describe("typeNames", () => {
  it("lists one or two English type names", () => {
    expect(typeNames(charizard as unknown as PokemonData)).toEqual(["Fire", "Flying"]);
    expect(typeNames(growlithe)).toEqual(["Fire"]);
  });
});

describe("distinctForms", () => {
  it("is just the base form for a Pokémon without other forms", () => {
    expect(distinctForms(bulbasaur as unknown as PokemonData)).toEqual([
      { key: "BULBASAUR", name: "Bulbasaur", stats: bulbasaur.stats, types: ["Grass", "Poison"] },
    ]);
  });

  it("drops entries identical to the base form, such as HO_OH_S", () => {
    expect(names(hoOh)).toEqual(["Ho-Oh"]);
  });

  it("keeps forms with their own stats, even with the same typing", () => {
    expect(names(dialga)).toEqual(["Dialga", "Dialga (Origin Forme)"]);
  });

  it("keeps forms with their own typing, even with the same stats", () => {
    expect(names(golem)).toEqual(["Golem", "Alolan Golem"]);
  });

  it("keeps regional forms with both, with their own numbers", () => {
    const [, hisuian] = distinctForms(growlithe);
    expect(hisuian).toEqual({
      key: "GROWLITHE_HISUIAN",
      name: "Hisuian Growlithe",
      stats: { attack: 142, defense: 92, stamina: 155 },
      types: ["Fire", "Rock"],
    });
  });

  it("accepts the API's [] for no forms", () => {
    expect(names({ ...growlithe, regionForms: [] as unknown as PokemonData["regionForms"] })).toEqual(["Growlithe"]);
  });
});

describe("distinctTypings", () => {
  it("groups forms that share a typing, as they share weaknesses", () => {
    expect(distinctTypings(distinctForms(dialga))).toEqual([
      { types: ["Steel", "Dragon"], names: ["Dialga", "Dialga (Origin Forme)"] },
    ]);
  });

  it("separates forms with different typings", () => {
    expect(distinctTypings(distinctForms(golem))).toEqual([
      { types: ["Rock", "Ground"], names: ["Golem"] },
      { types: ["Rock", "Electric"], names: ["Alolan Golem"] },
    ]);
  });
});

describe("formName", () => {
  it("keeps the API's name when it differs from the base form's", () => {
    expect(formName("GOLEM", "Golem", "GOLEM_ALOLA", "Alolan Golem")).toBe("Alolan Golem");
    expect(formName("DIALGA", "Dialga", "DIALGA_ORIGIN", "Dialga (Origin Forme)")).toBe("Dialga (Origin Forme)");
  });

  it("names regional forms the API calls by the base name", () => {
    // The live API names WOOPER_PALDEA just "Wooper".
    expect(formName("WOOPER", "Wooper", "WOOPER_PALDEA", "Wooper")).toBe("Paldean Wooper");
  });

  it("names other same-named forms from their form id", () => {
    expect(formName("WORMADAM", "Wormadam", "WORMADAM_TRASH", "Wormadam")).toBe("Wormadam (Trash)");
    expect(formName("MINIOR", "Minior", "MINIOR_METEOR_BLUE", "Minior")).toBe("Minior (Meteor Blue)");
    expect(formName("CALYREX", "Calyrex", "CALYREX_ICE_RIDER", undefined)).toBe("Calyrex (Ice Rider)");
  });

  it("gives distinctForms' tables different labels for same-named forms", () => {
    const wooper = record("WOOPER", "Wooper", { attack: 75, defense: 66, stamina: 146 }, ["Water", "Ground"], {
      WOOPER_PALDEA: { name: "Wooper", stats: { attack: 75, defense: 66, stamina: 146 }, types: ["Poison", "Ground"] },
    });
    expect(names(wooper)).toEqual(["Wooper", "Paldean Wooper"]);
  });
});
