import { Reward } from "@/interfaces/interfaces";
import { weServTransformURL } from "@/utils/weServTransform";
import Image from "next/image";
import React from "react";
import { Popover, PopoverContent, PopoverTrigger } from "../shadcn/popover";

/**
 * A unique React key for a reward. Names alone can repeat within a task
 * (e.g. two forms or costumes sharing a name), so the sprite is included.
 */
export function rewardKey(reward: Reward) {
  return `${reward.name}|${reward.image}`;
}

/**
 * Drops rewards that repeat an earlier one's name and sprite. They would
 * render as identical icons and share a React key; the first one is kept.
 */
export function uniqueRewards(rewards: Reward[]) {
  const seen = new Set<string>();
  return rewards.filter((reward) => {
    const key = rewardKey(reward);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const ResearchPokemonGrid = ({ rewards }: { rewards: Reward[] }) => {
  return (
    <div className="grid grid-cols-5 sm:grid-cols-3 xl:grid-cols-4">
      {uniqueRewards(rewards).map((pokemon) => (
        <Popover key={rewardKey(pokemon)}>
          <PopoverTrigger>
            <div className="relative w-18 h-18 m-1 hover:cursor-pointer">
              <Image
                src={weServTransformURL(pokemon.image, "pokedexImage")}
                alt={pokemon.name}
                fill
                sizes="80px"
                className="object-contain"
              />
              {pokemon.canBeShiny && (
                <div className="absolute top-0 right-0 flex gap-1 z-6 bg-background/80 rounded-sm mt-1 p-1">
                  <Image
                    src="/GoldSparkles.png"
                    width={12}
                    height={12}
                    alt="Possible Shiny"
                    title="Possible Shiny"
                    className="object-contain"
                  />
                </div>
              )}
            </div>
          </PopoverTrigger>
          <PopoverContent className="w-fit">
            <div className="flex flex-col items-center text-center">
              <p className="font-semibold">{pokemon.name}</p>
              <p>100% CP: {pokemon.combatPower.max}</p>
              {pokemon.canBeShiny && (
                <p className="text-yellow-400 font-semibold text-xs">
                  Can be shiny!
                </p>
              )}
            </div>
          </PopoverContent>
        </Popover>
      ))}
    </div>
  );
};

export default ResearchPokemonGrid;
