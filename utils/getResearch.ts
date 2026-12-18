import { Research, Reward } from "@/interfaces/interfaces";
import { fetchJson } from "./fetchJson";
import { getEggs } from "./getEggs";
import { ReleasedShinies, getReleasedShinies } from "./getReleasedShinies";
import { findSpecies, pokedexHrefForName } from "./pokedex";

export const RESEARCH_URL = "https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/research.json";

/**
 * Whether a reward can be shiny. The research feeds currently mark every
 * reward as never shiny (LeekDuck changed its markup), so this also says
 * yes when its shiny is released or it can hatch shiny right now.
 *
 * Forms and costumes have their own shiny releases. Only Alolan forms are
 * tracked by PoGoAPI, so other forms and costumes keep the feed's answer.
 */
export function rewardCanBeShiny(reward: Reward, released: ReleasedShinies, shinyHatches: Set<string>) {
  if (reward.canBeShiny || shinyHatches.has(reward.name)) return true;
  const species = findSpecies(reward.name);
  if (!species) return false;
  const { dexNr } = species.pokemon;
  if (species.match === "exact") return released.species.has(dexNr);
  if (species.match === "form" && /^Alolan\s/.test(reward.name)) return released.alolan.has(dexNr);
  return false;
}

export async function getResearch() {
  const [research, releasedShinies, eggs] = await Promise.all([
    fetchJson<Research[]>(RESEARCH_URL, { source: "getResearch", revalidate: 600 }),
    getReleasedShinies(),
    getEggs(),
  ]);
  if (!research) return null;

  const shinyHatches = new Set(
    (eggs ?? []).flatMap((group) => group.eggs).filter((egg) => egg.canBeShiny).map((egg) => egg.name),
  );

  // ScrapedDuck wraps task text in markup such as <span>; keep plain text.
  return {
    research: research.map((task) => ({
      ...task,
      text: task.text.replace(/<[^>]*>/g, "").trim(),
      // Worked out here, on the server, so the Pokédex index isn't sent to the browser.
      rewards: (task.rewards ?? []).map((reward) => ({
        ...reward,
        canBeShiny: rewardCanBeShiny(reward, releasedShinies, shinyHatches),
        href: pokedexHrefForName(reward.name, reward.image),
      })),
    })),
  };
}
