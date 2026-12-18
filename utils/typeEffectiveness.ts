export const TYPES = [
  "Normal", "Fire", "Water", "Grass", "Electric", "Ice", "Fighting", "Poison", "Ground",
  "Flying", "Psychic", "Bug", "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy",
] as const;

export type TypeName = (typeof TYPES)[number];

/** Each attacking type: the types it's super effective against, resisted by, and that are immune to it. */
const CHART: Record<TypeName, { strong: TypeName[]; resisted: TypeName[]; immune: TypeName[] }> = {
  Normal: { strong: [], resisted: ["Rock", "Steel"], immune: ["Ghost"] },
  Fire: { strong: ["Grass", "Ice", "Bug", "Steel"], resisted: ["Fire", "Water", "Rock", "Dragon"], immune: [] },
  Water: { strong: ["Fire", "Ground", "Rock"], resisted: ["Water", "Grass", "Dragon"], immune: [] },
  Grass: {
    strong: ["Water", "Ground", "Rock"],
    resisted: ["Fire", "Grass", "Poison", "Flying", "Bug", "Dragon", "Steel"],
    immune: [],
  },
  Electric: { strong: ["Water", "Flying"], resisted: ["Electric", "Grass", "Dragon"], immune: ["Ground"] },
  Ice: { strong: ["Grass", "Ground", "Flying", "Dragon"], resisted: ["Fire", "Water", "Ice", "Steel"], immune: [] },
  Fighting: {
    strong: ["Normal", "Ice", "Rock", "Dark", "Steel"],
    resisted: ["Poison", "Flying", "Psychic", "Bug", "Fairy"],
    immune: ["Ghost"],
  },
  Poison: { strong: ["Grass", "Fairy"], resisted: ["Poison", "Ground", "Rock", "Ghost"], immune: ["Steel"] },
  Ground: { strong: ["Fire", "Electric", "Poison", "Rock", "Steel"], resisted: ["Grass", "Bug"], immune: ["Flying"] },
  Flying: { strong: ["Grass", "Fighting", "Bug"], resisted: ["Electric", "Rock", "Steel"], immune: [] },
  Psychic: { strong: ["Fighting", "Poison"], resisted: ["Psychic", "Steel"], immune: ["Dark"] },
  Bug: {
    strong: ["Grass", "Psychic", "Dark"],
    resisted: ["Fire", "Fighting", "Poison", "Flying", "Ghost", "Steel", "Fairy"],
    immune: [],
  },
  Rock: { strong: ["Fire", "Ice", "Flying", "Bug"], resisted: ["Fighting", "Ground", "Steel"], immune: [] },
  Ghost: { strong: ["Psychic", "Ghost"], resisted: ["Dark"], immune: ["Normal"] },
  Dragon: { strong: ["Dragon"], resisted: ["Steel"], immune: ["Fairy"] },
  Dark: { strong: ["Psychic", "Ghost"], resisted: ["Fighting", "Dark", "Fairy"], immune: [] },
  Steel: { strong: ["Ice", "Rock", "Fairy"], resisted: ["Fire", "Water", "Electric", "Steel"], immune: [] },
  Fairy: { strong: ["Fighting", "Dragon", "Dark"], resisted: ["Fire", "Poison", "Steel"], immune: [] },
};

/**
 * Pokémon GO's multiplier for a net number of steps: +1 per super-effective
 * type, −1 per resisting type, −2 per immune one (GO has no true immunity).
 * Looked up, not multiplied, so 1.6 × 1.6 comes out as exactly 2.56.
 */
const MULTIPLIER_BY_STEPS: Record<number, number> = {
  2: 2.56,
  1: 1.6,
  0: 1,
  [-1]: 0.625,
  [-2]: 0.390625,
  [-3]: 0.244140625,
  [-4]: 0.152587890625,
};

function isType(type: string): type is TypeName {
  return (TYPES as readonly string[]).includes(type);
}

/** The damage multiplier of an attacking type against a Pokémon's types. Unknown types count as neutral. */
export function multiplierAgainst(attack: TypeName, defenders: string[]): number {
  const { strong, resisted, immune } = CHART[attack];
  let steps = 0;
  for (const defender of defenders.filter(isType)) {
    if (strong.includes(defender)) steps += 1;
    else if (resisted.includes(defender)) steps -= 1;
    else if (immune.includes(defender)) steps -= 2;
  }
  return MULTIPLIER_BY_STEPS[steps];
}

export interface TypeMultiplier {
  type: TypeName;
  multiplier: number;
}

/**
 * The attacking types a Pokémon takes more and less damage from, strongest
 * first, e.g. Charizard (Fire/Flying) is weak to Rock ×2.56, Water and
 * Electric ×1.6.
 */
export function defensiveProfile(types: string[]): { weak: TypeMultiplier[]; resists: TypeMultiplier[] } {
  const all = TYPES.map((type) => ({ type, multiplier: multiplierAgainst(type, types) }));
  return {
    // sort is stable, so ties keep the chart's order.
    weak: all.filter((t) => t.multiplier > 1).sort((a, b) => b.multiplier - a.multiplier),
    resists: all.filter((t) => t.multiplier < 1).sort((a, b) => a.multiplier - b.multiplier),
  };
}

const MULTIPLIER_LABELS = new Map<number, string>([
  [2.56, "2.56"],
  [1.6, "1.6"],
  [1, "1"],
  [0.625, "0.625"],
  [0.390625, "0.39"],
  [0.244140625, "0.244"],
  [0.152587890625, "0.153"],
]);

/** A multiplier as players write it: 2.56, 1.6, 0.625, 0.39, 0.244. */
export function formatMultiplier(multiplier: number): string {
  return MULTIPLIER_LABELS.get(multiplier) ?? String(multiplier);
}
