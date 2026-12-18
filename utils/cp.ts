import { Stats } from "@/interfaces/interfaces";

/** CP multipliers from the game master, for the levels the Pokédex page shows. */
export const CPM = {
  15: 0.51739395,
  20: 0.59740001,
  25: 0.667934,
  30: 0.7317,
  35: 0.76156384,
  40: 0.79030001,
  50: 0.84029999,
  51: 0.84529999,
} as const;

export type CpLevel = keyof typeof CPM;

/**
 * A Pokémon's CP at a level with the same IV in every stat (15 = a
 * "hundo"). The game's formula: floor of attack × √defense × √stamina ×
 * CPM² / 10, never below 10.
 */
export function cpAt(stats: Stats, level: CpLevel, iv = 15): number {
  const attack = stats.attack + iv;
  const defense = stats.defense + iv;
  const stamina = stats.stamina + iv;
  return Math.max(10, Math.floor((attack * Math.sqrt(defense) * Math.sqrt(stamina) * CPM[level] ** 2) / 10));
}

export interface CpRow {
  level: CpLevel;
  /** Where a Pokémon at this level comes from. */
  label: string;
  /** CP at 10/10/10, the lowest IVs research, raids and eggs give; `null` where there's no floor. */
  min: number | null;
  /** CP at 15/15/15. */
  max: number;
}

const ROWS: { level: CpLevel; label: string; hasFloor: boolean }[] = [
  { level: 15, label: "Research rewards", hasFloor: true },
  { level: 20, label: "Raids & eggs", hasFloor: true },
  { level: 25, label: "Weather-boosted raids", hasFloor: true },
  { level: 30, label: "Max wild", hasFloor: false },
  { level: 35, label: "Max wild (weather boosted)", hasFloor: false },
  { level: 40, label: "Level 40", hasFloor: false },
  { level: 50, label: "Level 50", hasFloor: false },
  { level: 51, label: "Best Buddy", hasFloor: false },
];

/** The rows of the Pokédex page's Hundo CPs table. */
export function cpRows(stats: Stats): CpRow[] {
  return ROWS.map(({ level, label, hasFloor }) => ({
    level,
    label,
    min: hasFloor ? cpAt(stats, level, 10) : null,
    max: cpAt(stats, level),
  }));
}
