"use client";

import { useMemo, useState } from "react";
import { RocketLineup, RocketPokemon } from "@/interfaces/interfaces";
import { FilterBox, SearchBox } from "../ClientComponents/SearchFilterBox";
import { EmptyState } from "../EmptyState";
import { LineupCard } from "./RocketLineupCard";

const lineupPokemon = (lineup: RocketLineup) => [
  ...lineup.firstPokemon,
  ...lineup.secondPokemon,
  ...lineup.thirdPokemon,
];

/** Whether a Pokémon's name contains the search text. */
export function pokemonMatches(pokemon: RocketPokemon, query: string) {
  return pokemon.name.toLowerCase().includes(query.trim().toLowerCase());
}

/**
 * Whether a line-up matches both the search and the type. The search finds
 * the member ("Cliff") or any of their Pokémon. The type is the grunt's own,
 * not their Pokémon's, so Giovanni, the leaders and untyped grunts never match one.
 */
export function lineupMatches(lineup: RocketLineup, query: string, type: string) {
  const q = query.trim().toLowerCase();
  if (type && lineup.type.toLowerCase() !== type.toLowerCase()) return false;
  return lineup.name.toLowerCase().includes(q) || lineupPokemon(lineup).some((p) => pokemonMatches(p, q));
}

/** The line-ups with a Pokémon or member search and a filter by the grunt's type. */
export function RocketBrowser({
  lineups,
  children,
}: {
  lineups: { leaders: RocketLineup[]; grunts: RocketLineup[] };
  children?: React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const filtering = Boolean(query.trim() || type);

  const sections = useMemo(
    () =>
      [
        { heading: "Giovanni & Leaders", all: lineups.leaders },
        { heading: "Grunts", all: lineups.grunts },
      ].map((section) => ({
        ...section,
        shown: section.all.filter((lineup) => lineupMatches(lineup, query, type)),
      })),
    [lineups, query, type],
  );
  const total = lineups.leaders.length + lineups.grunts.length;
  const shownCount = sections.reduce((count, section) => count + section.shown.length, 0);

  // Fade the Pokémon that didn't match the search. With no search, or when it
  // matched the member ("Cliff"), nothing fades.
  const dimmerFor = (lineup: RocketLineup) => {
    const q = query.trim().toLowerCase();
    if (lineup.name.toLowerCase().includes(q)) return undefined;
    return (pokemon: RocketPokemon) => !pokemonMatches(pokemon, q);
  };

  return (
    <div className="flex flex-col gap-8 max-w-350 mx-auto">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <SearchBox
            setQuery={setQuery}
            initialValue=""
            placeholder="Search Pokémon or members..."
            id="searchRocket"
            className="max-w-xs lg:max-w-sm min-w-52"
          />
          <FilterBox dataType="type" setFilter={setType} initialValue="" />
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {filtering ? `${shownCount} of ${total} line-ups` : `${total} line-ups`}
          </p>
        </div>
        {/* The key, passed in from the server. */}
        {children}
      </div>

      {shownCount === 0 && filtering ? (
        <EmptyState>No line-ups match your search</EmptyState>
      ) : (
        sections.map(({ heading, all, shown }) =>
          // While filtering, sections with no matches are left out.
          filtering && shown.length === 0 ? null : (
            <section key={heading} className="flex flex-col gap-3">
              <h2 className="text-2xl font-semibold">{heading}</h2>
              {all.length ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {shown.map((lineup) => (
                    <LineupCard key={lineup.name} lineup={lineup} dimmed={dimmerFor(lineup)} />
                  ))}
                </div>
              ) : (
                <EmptyState>No line-ups right now</EmptyState>
              )}
            </section>
          ),
        )
      )}
    </div>
  );
}
