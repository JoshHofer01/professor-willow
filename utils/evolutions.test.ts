// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  EvolutionEdge,
  EvolutionIndex,
  ancestorRules,
  countsForAncestor,
  evolutionFamily,
  isForm,
  regionOf,
} from "./evolutions";

const edge = (id: string, extra: Partial<EvolutionEdge> = {}): EvolutionEdge => ({
  id,
  candies: 25,
  item: null,
  quest: null,
  fromForm: null,
  ...extra,
});

// Shaped like data/evolutionIndex.json; the families mirror the real ones.
const index: EvolutionIndex = {
  CHARMANDER: { evolutions: [edge("CHARMELEON")], regionalForms: [] },
  CHARMELEON: { evolutions: [edge("CHARIZARD", { candies: 100 })], regionalForms: [] },
  EEVEE: {
    evolutions: ["VAPOREON", "JOLTEON", "FLAREON", "ESPEON", "UMBREON", "LEAFEON", "GLACEON", "SYLVEON"].map((id) =>
      edge(id),
    ),
    regionalForms: [],
  },
  POLIWAG: { evolutions: [edge("POLIWHIRL")], regionalForms: [] },
  POLIWHIRL: {
    evolutions: [edge("POLIWRATH", { candies: 100 }), edge("POLITOED", { candies: 100, item: "King's Rock" })],
    regionalForms: [],
  },
  WURMPLE: { evolutions: [edge("SILCOON"), edge("CASCOON")], regionalForms: [] },
  SILCOON: { evolutions: [edge("BEAUTIFLY")], regionalForms: [] },
  CASCOON: { evolutions: [edge("DUSTOX")], regionalForms: [] },
  MEOWTH: {
    evolutions: [edge("PERSIAN", { candies: 50 }), edge("PERRSERKER", { candies: 50, fromForm: "Galarian Meowth" })],
    regionalForms: ["Alolan Meowth", "Galarian Meowth"],
  },
  ZIGZAGOON: { evolutions: [edge("LINOONE", { candies: 50 })], regionalForms: ["Galarian Zigzagoon"] },
  LINOONE: {
    evolutions: [edge("OBSTAGOON", { candies: 100, fromForm: "Galarian Linoone" })],
    regionalForms: ["Galarian Linoone"],
  },
  MIME_JR: { evolutions: [edge("MR_MIME", { quest: "Walk 15 km with your buddy" })], regionalForms: [] },
  MR_MIME: { evolutions: [edge("MR_RIME", { fromForm: "Galarian Mr. Mime" })], regionalForms: ["Galarian Mr. Mime"] },
  WOOPER: {
    evolutions: [edge("QUAGSIRE"), edge("CLODSIRE", { fromForm: "Paldean Wooper" })],
    regionalForms: ["Paldean Wooper"],
  },
  // A malformed cycle must not loop forever.
  LOOP_A: { evolutions: [edge("LOOP_B")], regionalForms: [] },
  LOOP_B: { evolutions: [edge("LOOP_A")], regionalForms: [] },
};

const ids = (stages: ReturnType<typeof evolutionFamily>) => stages.map((stage) => stage.map((node) => node.id));

describe("evolutionFamily", () => {
  it("finds the whole three-stage family from any member", () => {
    const family = [["CHARMANDER"], ["CHARMELEON"], ["CHARIZARD"]];
    expect(ids(evolutionFamily("CHARMANDER", index))).toEqual(family);
    expect(ids(evolutionFamily("CHARMELEON", index))).toEqual(family);
    expect(ids(evolutionFamily("CHARIZARD", index))).toEqual(family);
  });

  it("keeps the evolution that leads to each Pokémon", () => {
    const [, [charmeleon], [charizard]] = evolutionFamily("CHARIZARD", index);
    expect(charmeleon).toEqual({ id: "CHARMELEON", parent: "CHARMANDER", edge: edge("CHARMELEON") });
    expect(charizard.edge?.candies).toBe(100);
  });

  it("lists every branch, e.g. Eevee's eight evolutions", () => {
    const [[eevee], evolutions] = evolutionFamily("UMBREON", index);
    expect(eevee.id).toBe("EEVEE");
    expect(evolutions).toHaveLength(8);
  });

  it("keeps an item a branch needs", () => {
    const [, , last] = evolutionFamily("POLIWAG", index);
    expect(last.map((node) => [node.id, node.edge?.item])).toEqual([
      ["POLIWRATH", null],
      ["POLITOED", "King's Rock"],
    ]);
  });

  it("knows each branch's parent when a stage has several", () => {
    const [, , last] = evolutionFamily("DUSTOX", index);
    expect(last.map((node) => [node.id, node.parent])).toEqual([
      ["BEAUTIFLY", "SILCOON"],
      ["DUSTOX", "CASCOON"],
    ]);
  });

  it("includes a regional form's evolution into another species", () => {
    const [, evolutions] = evolutionFamily("PERRSERKER", index);
    expect(evolutions.map((node) => [node.id, node.edge?.fromForm])).toEqual([
      ["PERSIAN", null],
      ["PERRSERKER", "Galarian Meowth"],
    ]);
  });

  it("is a family of one for a Pokémon that doesn't evolve", () => {
    expect(ids(evolutionFamily("MEWTWO", index))).toEqual([["MEWTWO"]]);
  });

  it("stops at a cycle instead of looping", () => {
    expect(ids(evolutionFamily("LOOP_A", index)).flat()).toEqual(["LOOP_B", "LOOP_A"]);
  });
});

describe("regionOf", () => {
  it.each([
    ["Galarian Linoone", "Galarian"],
    ["Paldean Wooper", "Paldean"],
    ["Dialga (Origin Forme)", null],
  ])("%s → %s", (name, region) => {
    expect(regionOf(name)).toBe(region);
  });
});

describe("isForm", () => {
  it.each([
    ["Galarian Meowth", "Galarian Meowth", true],
    ["Winter Attire Paldean Wooper", "Paldean Wooper", true],
    ["Galarian Farfetch’d", "Galarian Farfetch'd", true],
    ["Galarian Meowth wearing a holiday hat", "Galarian Meowth", true],
    ["Wooper", "Paldean Wooper", false],
    ["Meowth", "Galarian Meowth", false],
    ["Alolan Meowth", "Galarian Meowth", false],
  ])("%j is %j: %s", (name, form, expected) => {
    expect(isForm(name, form)).toBe(expected);
  });
});

describe("ancestorRules", () => {
  it("lists ancestors nearest first, with no form rules for an ordinary family", () => {
    expect(ancestorRules("CHARIZARD", index)).toEqual([
      { id: "CHARMELEON", onlyForm: null, excludeForms: [] },
      { id: "CHARMANDER", onlyForm: null, excludeForms: [] },
    ]);
  });

  it("is empty for a Pokémon with no pre-evolution", () => {
    expect(ancestorRules("CHARMANDER", index)).toEqual([]);
  });

  it("only counts the form that evolves, for a form-only evolution", () => {
    expect(ancestorRules("PERRSERKER", index)).toEqual([{ id: "MEOWTH", onlyForm: "Galarian Meowth", excludeForms: [] }]);
  });

  it("leaves out forms that evolve into another species", () => {
    expect(ancestorRules("PERSIAN", index)).toEqual([{ id: "MEOWTH", onlyForm: null, excludeForms: ["Galarian Meowth"] }]);
    expect(ancestorRules("QUAGSIRE", index)).toEqual([{ id: "WOOPER", onlyForm: null, excludeForms: ["Paldean Wooper"] }]);
  });

  it("carries a region up the family", () => {
    expect(ancestorRules("OBSTAGOON", index)).toEqual([
      { id: "LINOONE", onlyForm: "Galarian Linoone", excludeForms: [] },
      { id: "ZIGZAGOON", onlyForm: "Galarian Zigzagoon", excludeForms: [] },
    ]);
  });

  it("doesn't restrict a family whose regional form evolves within its species", () => {
    // Galarian Zigzagoon becomes Galarian Linoone, still a Linoone.
    expect(ancestorRules("LINOONE", index)).toEqual([{ id: "ZIGZAGOON", onlyForm: null, excludeForms: [] }]);
  });

  it("stops at an ancestor without the region's form", () => {
    // Mr. Rime comes from Galarian Mr. Mime, and Mime Jr. has no Galarian form.
    expect(ancestorRules("MR_RIME", index)).toEqual([{ id: "MR_MIME", onlyForm: "Galarian Mr. Mime", excludeForms: [] }]);
  });
});

describe("countsForAncestor", () => {
  it("applies an onlyForm rule", () => {
    const rule = { id: "ZIGZAGOON", onlyForm: "Galarian Zigzagoon", excludeForms: [] };
    expect(countsForAncestor("Galarian Zigzagoon", rule)).toBe(true);
    expect(countsForAncestor("Zigzagoon", rule)).toBe(false);
  });

  it("applies excludeForms", () => {
    const rule = { id: "MEOWTH", onlyForm: null, excludeForms: ["Galarian Meowth"] };
    expect(countsForAncestor("Meowth", rule)).toBe(true);
    expect(countsForAncestor("Alolan Meowth", rule)).toBe(true);
    expect(countsForAncestor("Galarian Meowth", rule)).toBe(false);
  });
});
