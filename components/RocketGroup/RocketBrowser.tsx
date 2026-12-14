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

/** Whether a Pokémon matches the search text and the type filter. */
export function pokemonMatches(pokemon: RocketPokemon, query: string, type: string) {
  const q = query.trim().toLowerCase();
  const t = type.toLowerCase();
  return (
    (!q || pokemon.name.toLowerCase().includes(q)) &&
    (!t || pokemon.types.some((pokemonType) => pokemonType.toLowerCase() === t))
  );
}

/**
 * Whether a line-up matches. Searching a member ("Cliff"), or no search:
 * it's a grunt of the chosen type or uses a Pokémon of that type.
 * Searching a Pokémon: one of its Pokémon matches the search and the type.
 */
export function lineupMatches(lineup: RocketLineup, query: string, type: string) {
  const q = query.trim().toLowerCase();
  const t = type.toLowerCase();
  const pokemon = lineupPokemon(lineup);

  if (!q || lineup.name.toLowerCase().includes(q)) {
    return !t || lineup.type.toLowerCase() === t || pokemon.some((p) => pokemonMatches(p, "", type));
  }
  return pokemon.some((p) => pokemonMatches(p, q, type));
}

/** The line-ups with a Pokémon search and a type filter, like the Pokédex. */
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

  // Fade the Pokémon that didn't match. When the search matched the member
  // ("Cliff"), only the type filter fades anything.
  const dimmerFor = (lineup: RocketLineup) => {
    const q = query.trim().toLowerCase();
    const pokemonQuery = q && lineup.name.toLowerCase().includes(q) ? "" : q;
    if (!pokemonQuery && !type) return undefined;
    return (pokemon: RocketPokemon) => !pokemonMatches(pokemon, pokemonQuery, type);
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
