import { EggPokemon } from "@/interfaces/interfaces";
import { EggGroup } from "@/utils/getEggs";
import { Card } from "../shadcn/card";
import { Badge } from "../shadcn/badge";
import { PokemonSprite } from "../PokemonGroup/PokemonSprite";
import ErrorPage from "../ErrorPage";
import { EmptyState } from "../EmptyState";

/** LeekDuck's top rarity tier, the only one marked. */
const RAREST_TIER = 5;

function EggTile({ egg }: { egg: EggPokemon }) {
  return (
    <li className="flex flex-col items-center gap-1 rounded-lg border-b-2 p-2 text-center">
      <PokemonSprite name={egg.name} image={egg.image} canBeShiny={egg.canBeShiny} href={egg.href} className="w-16 h-16" />
      <p className="text-sm font-semibold leading-tight">{egg.name}</p>
      <p className="text-xs text-muted-foreground">CP {egg.combatPower.max}</p>
      {egg.rarity >= RAREST_TIER && <Badge variant="outline">Rare</Badge>}
      {egg.isRegional && <Badge variant="outline">Regional</Badge>}
    </li>
  );
}

/** Every egg distance as a card, with Adventure Sync and gift eggs labelled. */
export function EggPoolDisplay({ groups }: { groups: EggGroup[] | null }) {
  if (!groups) return <ErrorPage />;
  if (!groups.length) return <EmptyState>No egg hatches listed right now</EmptyState>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 max-w-350 mx-auto">
      {groups.map((group) => {
        const sections = [
          { label: null, eggs: group.eggs.filter((e) => !e.isAdventureSync && !e.isGiftExchange) },
          { label: "Adventure Sync rewards", eggs: group.eggs.filter((e) => e.isAdventureSync) },
          { label: "From gifts", eggs: group.eggs.filter((e) => e.isGiftExchange) },
        ].filter((section) => section.eggs.length);

        return (
          <Card key={group.eggType} className="rounded-lg p-4 gap-3">
            <h2 className="text-2xl font-semibold">{group.eggType} Eggs</h2>
            {sections.map((section) => (
              <section key={section.label ?? "standard"} className="flex flex-col gap-2">
                {section.label && <Badge variant="outline">{section.label}</Badge>}
                <ul className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-5 gap-2">
                  {section.eggs.map((egg) => (
                    <EggTile key={`${egg.name}|${egg.image}`} egg={egg} />
                  ))}
                </ul>
              </section>
            ))}
          </Card>
        );
      })}
    </div>
  );
}
