export interface GameEvent {
  eventID: string;
  name: string;
  eventType: string;
  heading: string;
  link: string;
  image: string;
  start: string;
  end: string;
  status?: "live" | "upcoming" | "completed";
  extraData?: {
    communityday?: CommunityDayData;
    spotlight?: SpotlightData;
    /** Codes to redeem in the Pokémon GO web store. */
    promocodes?: string[];
  };
}

export interface SpotlightPokemon {
  name: string;
  image: string;
  canBeShiny: boolean;
}

export interface SpotlightData extends SpotlightPokemon {
  /** e.g. "2× Catch XP" */
  bonus: string;
  /** Every featured Pokémon; Spotlight Hours can feature more than one. */
  list?: SpotlightPokemon[];
}

export interface CommunityDayPokemon {
  name: string;
  image: string;
}

export interface CommunityDayData {
  /** The featured Pokémon, which have boosted shiny odds. */
  spawns?: CommunityDayPokemon[];
  /** Shiny forms available, including evolutions. */
  shinies?: CommunityDayPokemon[];
}

export interface PokemonDataMin {
  /** API id, e.g. `MR_MIME`; used for detail page URLs. */
  id: string;
  dexNr: number;
  generation: number;
  name: string;
  primaryType: string;
  secondaryType?: string | null;
  image?: string | null;
}

export interface PokemonData {
  id: string;
  formId?: string;
  dexNr: number;
  generation: number;
  names: LocalizedNames;
  stats: Stats;
  primaryType: PokemonType;
  secondaryType?: PokemonType | null;
  pokemonClass?: string;
  quickMoves: Record<string, Move>;
  cinematicMoves: Record<string, Move>;
  eliteQuickMoves: Record<string, Move>;
  eliteCinematicMoves: Record<string, Move>;
  assets: Assets;
  assetForms: AssetForm[];
  regionForms?: Record<string, PokemonData>;
  evolutions?: Evolution[];
  hasMegaEvolution?: boolean;
  /** The API sends [] when there are none. */
  megaEvolutions?: Record<string, MegaEvolution> | [];
  hasGigantamaxEvolution?: boolean;
}

/* Supporting / reusable types */
export interface LocalizedNames {
  English: string;
  German?: string;
  French?: string;
  Italian?: string;
  Japanese?: string;
  Korean?: string;
  Spanish?: string;
}

export interface Stats {
  stamina: number;
  attack: number;
  defense: number;
}

export interface PokemonType {
  type: string;
  names: LocalizedNames;
}

export interface MoveBuffs {
  activationChance: number;
  attackerAttackStatsChange: number;
  attackerDefenseStatsChange: number;
  targetAttackStatsChange: number;
  targetDefenseStatsChange: number;
}

export interface MoveCombat {
  energy: number;
  power: number;
  turns: number;
  buffs: MoveBuffs;
}

export interface Move {
  id: string;
  power: number;
  energy: number;
  durationMs: number;
  type: PokemonType;
  names: LocalizedNames;
  combat: MoveCombat;
}

export interface Assets {
  image: string;
  shinyImage: string;
}

export interface AssetForm {
  image: string;
  shinyImage: string;
  form: string;
  costume?: string;
  isFemale?: boolean;
}

export interface EvolutionItem {
  id: string;
  names: LocalizedNames;
}

export interface EvolutionQuest {
  id: string;
  type: string;
  names: LocalizedNames;
}

export interface Evolution {
  id: string;
  formId?: string;
  candies?: number;
  item?: EvolutionItem | null;
  quests?: EvolutionQuest[];
}

export interface MegaEvolution {
  id: string;
  names: LocalizedNames;
  stats: Stats;
  primaryType: PokemonType;
  secondaryType?: PokemonType | null;
  /** Mega Energy for the first Mega Evolution, e.g. 200. */
  energyCost?: number;
  /** pokemon-go-api's Mega art (some, e.g. Mega Skarmory, are the regular sprite); may be missing for a new Mega. */
  assets?: Assets | null;
}

export interface BattleResult {
  name: string;
  friendshipLevel: number;
  pokemonLevel: number;
  totalEstimator: number;
}

export interface BattleResults {
  easy: BattleResult;
  normal: BattleResult;
  hard: BattleResult;
}

export interface RaidPokemon {
  id: string;
  form: string;
  costume: string;
  assets: Assets;
  level: string;
  shiny: boolean;
  types: string[];
  counter: Record<string, number>;
  weather: string[];
  cpRange: [number, number];
  cpRangeBoost: [number, number];
  names: LocalizedNames;
  battleResult: BattleResults;
  shadow: boolean;
}

/** The API leaves out lists with no bosses (e.g. ultra_beast, ex). */
export interface RaidList {
  lvl1?: RaidPokemon[];
  lvl3?: RaidPokemon[];
  lvl5?: RaidPokemon[];
  mega?: RaidPokemon[];
  ultra_beast?: RaidPokemon[];
  legendary_mega?: RaidPokemon[];
  ex?: RaidPokemon[];
  shadow_lvl5?: RaidPokemon[];
  shadow_lvl3?: RaidPokemon[];
  shadow_lvl1?: RaidPokemon[];
}

export interface Raid {
  currentList: RaidList;
}

/** A Pokémon with boosted shiny odds during a time window. */
export interface ShiniesProps {
  /** Unique per Pokémon and window. */
  id: string;
  name: string;
  image: string;
  /** Pokédex page, when the Pokémon is in the index. */
  href: string | null;
  startDate: string;
  endDate: string;
  /** The event giving the boost, used to group tiles. */
  eventName?: string;
}

/** A Pokémon listed in one of a leak-duck event's sections. */
export interface LeakDuckPokemon {
  name: string;
  asset_url: string | null;
  shiny_available: boolean;
}

/** An event from leak-duck's events.json, which mirrors LeekDuck event pages. */
export interface LeakDuckEvent {
  title: string;
  category: string;
  article_url: string;
  banner_url: string;
  description: string;
  /** False for events at one instant worldwide, which are in-person city events. */
  is_local_time: boolean;
  /** Unix seconds when `is_local_time` is false, otherwise an offset-less ISO time. */
  start_time: number | string;
  end_time: number | string;
  /** Page sections: `bonuses` is text, every other section lists Pokémon. */
  details: {
    bonuses?: string[];
    [section: string]: LeakDuckPokemon[] | string[] | undefined;
  };
}

export interface MaxBattle {
  /** The API sends an empty array, not an object, when no battles are on. */
  currentList: MaxBattleList;
}

export interface MaxBattleList {
  tier_1?: BattlePokemon[];
  tier_2?: BattlePokemon[];
  tier_3?: BattlePokemon[];
  tier_4?: BattlePokemon[];
  tier_5?: BattlePokemon[];
  tier_6?: BattlePokemon[];
}

export interface BattlePokemon {
  id: string;
  assets: Assets;
  /** Battle tier, 1-6. */
  level: number | string;
  shiny: boolean;
  types: string[];
  cpRange: [number, number];
  names: LocalizedNames;
  shadow: boolean;
}

export interface Research {
  text: string;
  type: string;
  rewards: Reward[];
}

export interface Reward {
  name: string;
  image: string;
  canBeShiny: boolean;
  combatPower: {
    min: number;
    max: number;
  };
  /** Pokédex page, added by getResearch when the index knows the Pokémon. */
  href?: string | null;
}

/** A Pokémon hatching from an egg, from ScrapedDuck's eggs.json. */
export interface EggPokemon {
  name: string;
  /** e.g. "5 km" */
  eggType: string;
  isAdventureSync: boolean;
  isGiftExchange: boolean;
  isRegional?: boolean;
  image: string;
  canBeShiny: boolean;
  combatPower: { min: number; max: number };
  /** LeekDuck's rarity tier: 1 (common) to 5 (rarest). */
  rarity: number;
  /** Pokédex page, added by getEggs when the index knows the Pokémon. */
  href?: string | null;
}

export interface RocketPokemon {
  name: string;
  image: string;
  types: string[];
  /** The Pokémon you can catch after winning. */
  isEncounter: boolean;
  canBeShiny: boolean;
  /** Pokédex page, added by getRocketLineups when the index knows the Pokémon. */
  href?: string | null;
}

/** A Team GO Rocket member's line-up, from ScrapedDuck's rocketLineups.json. */
export interface RocketLineup {
  name: string;
  /** e.g. "Team GO Rocket Leader" */
  title: string;
  /** A grunt's type, e.g. "fire"; empty for Giovanni, the leaders and grunts without one. */
  type: string;
  firstPokemon: RocketPokemon[];
  secondPokemon: RocketPokemon[];
  thirdPokemon: RocketPokemon[];
}
