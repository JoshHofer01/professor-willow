import { RocketLineup, RocketPokemon } from "@/interfaces/interfaces";
import { cn } from "@/lib/utils";
import { Card } from "../shadcn/card";
import { Badge } from "../shadcn/badge";
import { PokemonSprite } from "../PokemonGroup/PokemonSprite";
import ErrorPage from "../ErrorPage";

function Slot({ label, pokemon }: { label: string; pokemon: RocketPokemon[] }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <ul className="flex flex-wrap gap-1">
        {pokemon.map((p) => (
          <li
            key={p.name}
            className={cn("flex flex-col items-center rounded-lg p-1", p.isEncounter && "ring-2 ring-primary")}
          >
            <PokemonSprite name={`Shadow ${p.name}`} image={p.image} canBeShiny={p.canBeShiny} className="w-12 h-12" />
            <span className="text-xs">{p.name}</span>
            {p.isEncounter && <span className="sr-only">(can be caught)</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function LineupCard({ lineup }: { lineup: RocketLineup }) {
  return (
    <Card className="rounded-lg p-4 gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">{lineup.name}</h3>
          <p className="text-xs text-muted-foreground">{lineup.title}</p>
        </div>
        {lineup.type && <Badge variant="outline" className="capitalize">{lineup.type}</Badge>}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Slot label="First" pokemon={lineup.firstPokemon} />
        <Slot label="Second" pokemon={lineup.secondPokemon} />
        <Slot label="Third" pokemon={lineup.thirdPokemon} />
      </div>
    </Card>
  );
}

/** The boss and leaders, then every grunt. Catchable Pokémon are ringed. */
export function RocketLineupsDisplay({
  lineups,
}: {
  lineups: { leaders: RocketLineup[]; grunts: RocketLineup[] } | null;
}) {
  if (!lineups) return <ErrorPage />;

  return (
    <div className="flex flex-col gap-8 max-w-350 mx-auto">
      <p className="text-sm text-muted-foreground">
        <span className="inline-block size-3 rounded-sm ring-2 ring-primary align-middle mr-2" aria-hidden="true" />
        Ringed Pokémon can be caught after you win.
      </p>
      {[
        { heading: "Giovanni & Leaders", list: lineups.leaders },
        { heading: "Grunts", list: lineups.grunts },
      ].map(({ heading, list }) => (
        <section key={heading} className="flex flex-col gap-3">
          <h2 className="text-2xl font-semibold">{heading}</h2>
          {list.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {list.map((lineup) => (
                <LineupCard key={lineup.name} lineup={lineup} />
              ))}
            </div>
          ) : (
            <ErrorPage message="No line-ups right now" />
          )}
        </section>
      ))}
    </div>
  );
}
