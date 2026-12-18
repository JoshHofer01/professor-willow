// Server-only: this module imports the evolution index, which the browser never needs.
import evolutionData from "@/data/evolutionIndex.json";

export interface EvolutionEdge {
  /** The species it evolves into, e.g. `CHARMELEON`. */
  id: string;
  candies: number | null;
  /** e.g. "King's Rock". */
  item: string | null;
  /** e.g. "Walk 10 km with your buddy". */
  quest: string | null;
  /** The form that evolves this way, when only one does, e.g. "Galarian Meowth" → Perrserker. */
  fromForm: string | null;
}

export interface EvolutionEntry {
  evolutions: EvolutionEdge[];
  /** Forms with their own stats or typing, e.g. "Galarian Zigzagoon". */
  regionalForms: string[];
}

export type EvolutionIndex = Record<string, EvolutionEntry>;

export const evolutionIndex = evolutionData as EvolutionIndex;

/** A Pokémon in a family tree, with the evolution that leads to it. */
export interface FamilyNode {
  id: string;
  parent: string | null;
  edge: EvolutionEdge | null;
}

function parentsOf(index: EvolutionIndex) {
  const parents = new Map<string, { parent: string; edge: EvolutionEdge }>();
  for (const [parent, entry] of Object.entries(index)) {
    for (const edge of entry.evolutions) {
      if (!parents.has(edge.id)) parents.set(edge.id, { parent, edge });
    }
  }
  return parents;
}

/**
 * A Pokémon's whole family, one array per stage from the first, e.g.
 * [[Charmander], [Charmeleon], [Charizard]], or Eevee and its eight
 * evolutions. A Pokémon that neither evolves nor evolves from anything is a
 * family of one.
 */
export function evolutionFamily(id: string, index: EvolutionIndex = evolutionIndex): FamilyNode[][] {
  const parents = parentsOf(index);

  let root = id;
  const climbed = new Set([root]);
  for (let link = parents.get(root); link && !climbed.has(link.parent); link = parents.get(root)) {
    root = link.parent;
    climbed.add(root);
  }

  const stages: FamilyNode[][] = [[{ id: root, parent: null, edge: null }]];
  const seen = new Set([root]);
  while (true) {
    const next = stages[stages.length - 1].flatMap((node) =>
      (index[node.id]?.evolutions ?? [])
        .filter((edge) => !seen.has(edge.id))
        .map((edge) => {
          seen.add(edge.id);
          return { id: edge.id, parent: node.id, edge };
        }),
    );
    if (!next.length) return stages;
    stages.push(next);
  }
}

const REGION_WORDS = ["Alolan", "Galarian", "Hisuian", "Paldean"];

/** The region of a form's name, e.g. "Galarian" for "Galarian Linoone". */
export function regionOf(formName: string): string | null {
  const first = formName.split(" ")[0];
  return REGION_WORDS.includes(first) ? first : null;
}

/** Which of an ancestor's listings count as a way to get this Pokémon. */
export interface AncestorRule {
  id: string;
  /** Only listings of this form count, e.g. "Galarian Zigzagoon" for Obstagoon. */
  onlyForm: string | null;
  /** Listings of these forms don't count: they evolve into something else (Galarian Meowth isn't a Persian). */
  excludeForms: string[];
}

/**
 * The Pokémon that evolve into this one, nearest first, with which of their
 * forms count. A form-only evolution carries its region up the family:
 * Obstagoon comes from Galarian Linoone, which comes from Galarian
 * Zigzagoon. The walk stops at an ancestor without that region's form
 * (Mr. Rime comes from Galarian Mr. Mime, but Mime Jr. has no Galarian form).
 */
export function ancestorRules(id: string, index: EvolutionIndex = evolutionIndex): AncestorRule[] {
  const parents = parentsOf(index);
  const rules: AncestorRule[] = [];
  const seen = new Set([id]);
  let region: string | null = null;

  for (let child = id, link = parents.get(child); link && !seen.has(link.parent); link = parents.get(child)) {
    const { parent, edge } = link;
    seen.add(parent);

    let onlyForm: string | null = null;
    if (edge.fromForm) {
      onlyForm = edge.fromForm;
      region = regionOf(edge.fromForm);
    } else if (region) {
      const regional = index[parent]?.regionalForms.find((form) => regionOf(form) === region);
      if (!regional) break;
      onlyForm = regional;
    }

    const excludeForms = onlyForm
      ? []
      : (index[parent]?.evolutions ?? [])
          .filter((other) => other.id !== child && other.fromForm)
          .map((other) => other.fromForm as string);

    rules.push({ id: parent, onlyForm, excludeForms });
    child = parent;
  }
  return rules;
}

/** Feed names reduced for comparing with form names: straight apostrophes, no costume or variant. */
function comparable(name: string) {
  return name
    .replace(/’/g, "'")
    .replace(/\s+wearing\s.*$/i, "")
    .replace(/\s*\(.*\)$/, "")
    .trim()
    .toLowerCase();
}

/**
 * Whether a feed's name is a given form, ignoring leading words:
 * "Winter Attire Paldean Wooper" is "Paldean Wooper", "Galarian Farfetch’d"
 * is "Galarian Farfetch'd", but "Wooper" isn't "Paldean Wooper".
 */
export function isForm(feedName: string, form: string): boolean {
  const name = comparable(feedName);
  const target = comparable(form);
  return name === target || name.endsWith(` ${target}`);
}

/** Whether an ancestor's listing counts under its rule. */
export function countsForAncestor(feedName: string, rule: AncestorRule): boolean {
  if (rule.onlyForm) return isForm(feedName, rule.onlyForm);
  return !rule.excludeForms.some((form) => isForm(feedName, form));
}
