// npm run pokemon:index
// Recommended to run minimally once per Pokemon GO update cycle

import { writeFile } from "fs/promises";

const filepath = "data/pokemonIndex.json";
const evolutionsPath = "data/evolutionIndex.json";

const english = (value) => value?.names?.English ?? null;

const typesOf = (record) =>
  [english(record.primaryType), english(record.secondaryType)].filter(Boolean).join("/");

const sameStats = (a, b) =>
  a?.attack === b?.attack && a?.defense === b?.defense && a?.stamina === b?.stamina;

// Keep in step with formName in utils/pokemonForms.ts.
const REGIONS = { ALOLA: "Alolan", GALARIAN: "Galarian", HISUIAN: "Hisuian", PALDEA: "Paldean" };

/**
 * A form's name as players say it. The API names some forms exactly like
 * their base form (WOOPER_PALDEA is just "Wooper"), so those are named
 * from their form id: "Paldean Wooper", "Wormadam (Trash)".
 */
function formName(record, key, form) {
  const base = english(record);
  const name = english(form);
  if (name && name !== base) return name;
  const suffix = key.startsWith(`${record.id}_`) ? key.slice(record.id.length + 1) : key;
  if (REGIONS[suffix]) return `${REGIONS[suffix]} ${base}`;
  const words = suffix.split("_").map((word) => word.charAt(0) + word.slice(1).toLowerCase());
  return `${base} (${words.join(" ")})`;
}

/** One evolution: the species it becomes, its candy, item and quest, and the form it needs. */
function toEdge(evolution, fromForm) {
  const quests = (evolution.quests ?? []).map(english).filter(Boolean);
  return {
    id: evolution.id,
    candies: Number.isInteger(evolution.candies) && evolution.candies > 0 ? evolution.candies : null,
    item: english(evolution.item),
    quest: quests.length ? quests.join("; ") : null,
    fromForm,
  };
}

/**
 * Evolutions by species, for family trees and "earlier in its family".
 * Server-only: nothing the browser loads may import it.
 *
 * Edges come from each record's top-level `evolutions`, plus each regional
 * form's evolution into a species the base form doesn't become (Galarian
 * Meowth → Perrserker), tagged with that form's name. `regionalForms` lists
 * forms with their own stats or typing, which carry a family's region
 * (Galarian Zigzagoon → Galarian Linoone → Obstagoon).
 */
function buildEvolutionIndex(pokemonData) {
  const index = {};
  for (const record of pokemonData) {
    // Zygarde's form changes are listed as evolutions into itself; they aren't a family.
    const isEvolution = (evolution) => evolution.id !== record.id;
    const evolutions = (record.evolutions ?? []).filter(isEvolution).map((evolution) => toEdge(evolution, null));
    const targets = new Set(evolutions.map((edge) => edge.id));
    const forms = Array.isArray(record.regionForms) ? [] : Object.entries(record.regionForms ?? {});

    for (const [key, form] of forms) {
      for (const evolution of (form.evolutions ?? []).filter(isEvolution)) {
        if (targets.has(evolution.id)) continue;
        targets.add(evolution.id);
        evolutions.push(toEdge(evolution, formName(record, key, form)));
      }
    }

    const regionalForms = forms
      .filter(([, form]) => !sameStats(form.stats, record.stats) || typesOf(form) !== typesOf(record))
      .map(([key, form]) => formName(record, key, form));

    if (evolutions.length || regionalForms.length) index[record.id] = { evolutions, regionalForms };
  }
  return index;
}

async function getPokemonIndex() {
  const response = await fetch(
    "https://pokemon-go-api.github.io/pokemon-go-api/api/pokedex.json"
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch pokemon: ${response.status}`);
  }

  const pokemonData = await response.json();

  // Filter data into PokemonDataMin type
  const pokemonDataMin = pokemonData.map((element) => ({
    id: element.id,
    dexNr: element.dexNr,
    generation: element.generation,
    name: element.names.English,
    primaryType: element.primaryType.names.English,
    secondaryType: element.secondaryType ? element.secondaryType.names.English : null,
    // Sprites come from PokeAPI by dex number, so every entry has one, even
    // when pokemon-go-api has no assets for it.
    image: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${element.dexNr}.png`,
  }));

  await writeFile(filepath, JSON.stringify(pokemonDataMin, null, 2));
  console.log("Pokemon Index JSON Written to", filepath);

  await writeFile(evolutionsPath, JSON.stringify(buildEvolutionIndex(pokemonData), null, 2));
  console.log("Evolution Index JSON Written to", evolutionsPath);
}

getPokemonIndex().catch((error) => {
  console.error("Failed to get pokemon data:", error);
  process.exit(1);
});
