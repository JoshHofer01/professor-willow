"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { EggGroup } from "@/utils/getEggs";
import { PokemonSprite } from "../../PokemonGroup/PokemonSprite";
import { WidgetEmptyState } from "./WidgetEmptyState";

/** The egg pool, one distance at a time. */
export function EggPool({ groups }: { groups: EggGroup[] | null }) {
  const [selected, setSelected] = useState(0);

  if (!groups?.length) return <WidgetEmptyState>Egg data is unavailable</WidgetEmptyState>;

  const group = groups[Math.min(selected, groups.length - 1)];
  const sections = [
    { label: null, eggs: group.eggs.filter((e) => !e.isAdventureSync && !e.isGiftExchange) },
    { label: "Adventure Sync rewards", eggs: group.eggs.filter((e) => e.isAdventureSync) },
    { label: "From gifts", eggs: group.eggs.filter((e) => e.isGiftExchange) },
  ].filter((section) => section.eggs.length);

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Egg distance" className="flex flex-wrap gap-1">
        {groups.map((g, i) => (
          <button
            key={g.eggType}
            type="button"
            aria-pressed={g === group}
            onClick={() => setSelected(i)}
            className={cn(
              "rounded-md px-2 py-1 text-xs font-semibold transition-colors hover:bg-nav-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              g === group ? "bg-primary text-primary-foreground hover:bg-primary/90" : "text-muted-foreground",
            )}
          >
            {g.eggType}
          </button>
        ))}
      </div>
      {sections.map((section) => (
        <div key={section.label ?? "standard"} className="flex flex-col gap-1">
          {section.label && <p className="text-xs font-semibold text-muted-foreground">{section.label}</p>}
          <ul className="grid grid-cols-4 gap-2">
            {section.eggs.map((egg) => (
              <li key={`${egg.name}|${egg.image}`} className="flex justify-center">
                <PokemonSprite name={egg.name} image={egg.image} canBeShiny={egg.canBeShiny} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
