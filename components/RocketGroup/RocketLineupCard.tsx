import { RocketLineup, RocketPokemon } from "@/interfaces/interfaces";
import { cn } from "@/lib/utils";
import { Badge } from "../shadcn/badge";
import { Card } from "../shadcn/card";
import { PokemonSprite } from "../PokemonGroup/PokemonSprite";

/** One battle slot: a lane of equal-sized tiles, catchable ones highlighted. */
function Slot({
  label,
  pokemon,
  dimmed,
}: {
  label: string;
  pokemon: RocketPokemon[];
  dimmed?: (pokemon: RocketPokemon) => boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg bg-background/40 p-1.5">
      <p className="text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <ul className="flex flex-col gap-1.5">
        {pokemon.map((p) => (
          <li
            key={p.name}
            data-catchable={p.isEncounter || undefined}
            data-dimmed={dimmed?.(p) || undefined}
            className={cn(
              "flex h-24 flex-col items-center justify-center gap-1 rounded-md border border-transparent p-1 text-center transition-opacity",
              p.isEncounter && "border-primary bg-primary/15",
              // While searching or filtering, fade the Pokémon that didn't match.
              dimmed?.(p) && "opacity-35",
            )}
          >
            <PokemonSprite
              name={`Shadow ${p.name}`}
              image={p.image}
              canBeShiny={p.canBeShiny}
              href={p.href}
              className="w-12 h-12 shrink-0"
            />
            <span className="line-clamp-2 text-xs leading-tight">{p.name}</span>
            {p.isEncounter && <span className="sr-only">(can be caught)</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LineupCard({
  lineup,
  dimmed,
}: {
  lineup: RocketLineup;
  dimmed?: (pokemon: RocketPokemon) => boolean;
}) {
  return (
    <Card className="rounded-lg p-4 gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">{lineup.name}</h3>
          <p className="text-xs text-muted-foreground">{lineup.title}</p>
        </div>
        {lineup.type && (
          <Badge variant="outline" className="capitalize">
            {lineup.type}
          </Badge>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Slot label="First" pokemon={lineup.firstPokemon} dimmed={dimmed} />
        <Slot label="Second" pokemon={lineup.secondPokemon} dimmed={dimmed} />
        <Slot label="Third" pokemon={lineup.thirdPokemon} dimmed={dimmed} />
      </div>
    </Card>
  );
}
