import { RocketLineup } from "@/interfaces/interfaces";
import { encounters } from "@/utils/getRocketLineups";
import { PokemonSprite } from "../../PokemonGroup/PokemonSprite";
import { EmptyState } from "../../EmptyState";

/** Giovanni and the leaders, with the shadow Pokémon each leaves to catch. */
export function RocketLeaders({ leaders }: { leaders: RocketLineup[] | null }) {
  if (!leaders?.length) return <EmptyState>Rocket line-ups are unavailable</EmptyState>;

  return (
    <ul className="flex flex-col divide-y">
      {leaders.map((leader) => (
        <li key={leader.name} className="flex items-center justify-between gap-3 py-2">
          <div className="min-w-0">
            <p className="font-semibold">{leader.name}</p>
            <p className="text-xs text-muted-foreground">{leader.title}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <span className="text-xs text-muted-foreground">Catch</span>
            {encounters(leader).map((pokemon) => (
              <PokemonSprite
                key={pokemon.name}
                name={`Shadow ${pokemon.name}`}
                image={pokemon.image}
                canBeShiny={pokemon.canBeShiny}
                href={pokemon.href}
                className="w-12 h-12"
              />
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
