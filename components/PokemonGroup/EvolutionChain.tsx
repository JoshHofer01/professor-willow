import { cn } from "@/lib/utils";
import { EvolutionEdge, FamilyNode } from "@/utils/evolutions";
import { getPkmnImgUrl } from "@/utils/getPkmnImgUrl";
import { findPokemonById, pokemonHref } from "@/utils/pokedex";
import { PokemonSection } from "./PokemonSection";
import { PokemonSprite } from "./PokemonSprite";

const nameOf = (id: string) => findPokemonById(id)?.name ?? id.charAt(0) + id.slice(1).toLowerCase();

/** What an evolution needs, e.g. ["100 candy", "King's Rock"] or ["From Galarian Meowth", "50 candy"]. */
export function evolutionRequirements(edge: EvolutionEdge, parent?: string): string[] {
  return [
    edge.fromForm ? `From ${edge.fromForm}` : parent ? `From ${parent}` : null,
    edge.candies ? `${edge.candies} candy` : null,
    edge.item,
    edge.quest,
  ].filter((line): line is string => Boolean(line));
}

function FamilyMember({ node, current, showParent }: { node: FamilyNode; current: boolean; showParent: boolean }) {
  const pokemon = findPokemonById(node.id);
  const name = nameOf(node.id);
  const requirements = node.edge
    ? evolutionRequirements(node.edge, showParent && node.parent ? nameOf(node.parent) : undefined)
    : [];

  return (
    <li
      className={cn(
        "flex w-32 flex-col items-center gap-1 rounded-lg p-2 text-center",
        current && "ring-2 ring-primary",
      )}
      aria-current={current ? "page" : undefined}
    >
      {requirements.length > 0 && (
        <p className="text-xs text-muted-foreground">{requirements.join(" · ")}</p>
      )}
      <PokemonSprite
        name={name}
        image={pokemon ? getPkmnImgUrl(pokemon.dexNr) : "/QuestionMark.png"}
        href={current || !pokemon ? null : pokemonHref(node.id)}
        className="h-20 w-20"
      />
      <span className="text-sm font-semibold">{name}</span>
      {current && <span className="text-xs text-primary">This Pokémon</span>}
    </li>
  );
}

/**
 * A Pokémon's family, one column per stage, with what each evolution
 * costs. Nothing for a Pokémon that neither evolves nor evolves from one.
 */
export function EvolutionChain({ stages, currentId }: { stages: FamilyNode[][]; currentId: string }) {
  if (stages.length < 2) return null;

  return (
    <PokemonSection title="Evolutions">
      <ol className="flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-center">
        {stages.map((stage, index) => (
          <li key={stage.map((node) => node.id).join("|")} className="flex flex-col items-center gap-3 sm:flex-row sm:items-center">
            {index > 0 && (
              <span aria-hidden="true" className="text-muted-foreground">
                <span className="sm:hidden">↓</span>
                <span className="hidden sm:inline">→</span>
              </span>
            )}
            <ul className="flex flex-wrap justify-center gap-2" aria-label={`Stage ${index + 1}`}>
              {stage.map((node) => (
                <FamilyMember
                  key={node.id}
                  node={node}
                  current={node.id === currentId}
                  showParent={index > 0 && stages[index - 1].length > 1}
                />
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted-foreground">
        Some evolutions also need a lure, time of day or other condition not listed here.
      </p>
    </PokemonSection>
  );
}
