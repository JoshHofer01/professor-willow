"use client";

import { useMemo, useState } from "react";
import { Research } from "@/interfaces/interfaces";
import { SearchBox } from "../ClientComponents/SearchFilterBox";
import { EmptyState } from "../EmptyState";
import { Card } from "../shadcn/card";
import ResearchPokemonGrid from "./ResearchPokemonGrid";

/** Tasks whose text, or any reward's name, contains the query (case-insensitive). */
export function filterResearch(tasks: Research[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return tasks;
  return tasks.filter(
    (task) =>
      task.text.toLowerCase().includes(q) ||
      task.rewards.some((reward) => reward.name.toLowerCase().includes(q)),
  );
}

/** The research task cards, with a search box over task text and reward Pokémon. */
export function ResearchBrowser({ tasks, children }: { tasks: Research[]; children?: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => filterResearch(tasks, query), [tasks, query]);

  return (
    <div className="flex flex-col gap-4 max-w-350 mx-auto">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <SearchBox
          setQuery={setQuery}
          initialValue=""
          placeholder="Search tasks or Pokémon..."
          id="searchResearch"
          className="max-w-xs lg:max-w-sm min-w-52"
        />
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {query.trim() ? `${shown.length} of ${tasks.length} tasks` : `${tasks.length} tasks`}
        </p>
      </div>
      {/* The key, passed in from the server. */}
      {children}
      {shown.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {/* Task texts repeat (e.g. "Win a raid" with different rewards). */}
          {shown.map((task, index) => (
            <Card key={`${task.text}-${index}`} className="rounded-lg p-4 gap-3">
              <h2 className="text-lg font-semibold">{task.text}</h2>
              <ResearchPokemonGrid rewards={task.rewards} />
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState>No tasks or Pokémon match “{query.trim()}”</EmptyState>
      )}
    </div>
  );
}
