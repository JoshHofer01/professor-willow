import { Reward } from "@/interfaces/interfaces";
import { cn } from "@/lib/utils";
import Link from "next/link";
import React from "react";
import { PokemonSprite } from "../PokemonGroup/PokemonSprite";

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

/** One reward: sprite, name and 100% CP; links to its Pokédex page when there is one. */
function RewardTile({ reward }: { reward: Reward }) {
  const content = (
    <>
      <PokemonSprite name={reward.name} image={reward.image} canBeShiny={reward.canBeShiny} className="w-16 h-16" />
      <span className="w-full text-center text-xs leading-tight line-clamp-2">{reward.name}</span>
      <span className="text-[11px] text-muted-foreground">CP {reward.combatPower.max}</span>
    </>
  );
  const tileClass = "flex w-full flex-col items-center gap-0.5 rounded-lg border-b-2 p-1";

  return reward.href ? (
    <Link
      href={reward.href}
      // One clear name, instead of the sprite, sparkle and text read in turn.
      aria-label={`${reward.name}, 100% CP ${reward.combatPower.max}${reward.canBeShiny ? ", can be shiny" : ""}`}
      className={cn(
        tileClass,
        "transition-colors hover:bg-nav-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
      )}
    >
      {content}
    </Link>
  ) : (
    <div className={tileClass}>{content}</div>
  );
}

const ResearchPokemonGrid = ({ rewards }: { rewards: Reward[] }) => {
  return (
    // As many columns as fit, never narrower than a sprite and its name need.
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-2">
      {uniqueRewards(rewards).map((reward) => (
        <li key={rewardKey(reward)} className="flex">
          <RewardTile reward={reward} />
        </li>
      ))}
    </ul>
  );
};

export default ResearchPokemonGrid;
