import { cn } from "@/lib/utils";
import { pokemonTypeColorMap } from "@/utils/maps";
import { TypeMultiplier, defensiveProfile, formatMultiplier } from "@/utils/typeEffectiveness";
import { PokemonSection } from "./PokemonSection";

/** A type badge with a damage multiplier, e.g. "Rock ×2.56". */
export function TypeMultiplierBadge({ type, multiplier }: TypeMultiplier) {
  return (
    <span
      className={cn(
        "rounded-md px-2 py-0.5 text-xs font-semibold text-white",
        pokemonTypeColorMap[type] ?? "bg-gray-400",
      )}
    >
      {type} ×{formatMultiplier(multiplier)}
    </span>
  );
}

/** The two lists of badges for one typing: what hits it harder and what hits it softer. */
export function DefensiveProfile({ types }: { types: string[] }) {
  const { weak, resists } = defensiveProfile(types);
  return (
    <div className="flex flex-col gap-3">
      {[
        { label: "Takes more damage from", list: weak },
        { label: "Takes less damage from", list: resists },
      ]
        .filter(({ list }) => list.length > 0)
        .map(({ label, list }) => (
          <div key={label} className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-muted-foreground">{label}</p>
            <ul className="flex flex-wrap gap-2" aria-label={label}>
              {list.map((entry) => (
                <li key={entry.type}>
                  <TypeMultiplierBadge {...entry} />
                </li>
              ))}
            </ul>
          </div>
        ))}
    </div>
  );
}

/** Weaknesses and resistances, one profile per typing among the Pokémon's forms. */
export function TypeEffectiveness({ typings }: { typings: { types: string[]; names: string[] }[] }) {
  const labelled = typings.length > 1;
  return (
    <PokemonSection title="Weaknesses & resistances">
      {typings.map(({ types, names }) => (
        <div key={types.join("/")} className="flex flex-col gap-2">
          {labelled && (
            <h3 className="text-sm font-semibold text-primary">
              {names.join(", ")} ({types.join("/")})
            </h3>
          )}
          <DefensiveProfile types={types} />
        </div>
      ))}
    </PokemonSection>
  );
}
