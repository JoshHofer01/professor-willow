import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Whether a Pokémon's shiny is in Pokémon GO. `released` is `null` when
 * the shiny feed is down: nothing is shown rather than a guess.
 */
export function ShinyBadge({ released, label = "Shiny" }: { released: boolean | null; label?: string }) {
  if (released === null) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        released ? "border-yellow-400 text-yellow-400" : "border-muted-foreground/40 text-muted-foreground",
      )}
    >
      {released && <Sparkles aria-hidden="true" className="size-3.5" />}
      {released ? `${label} available` : `${label} not yet released`}
    </span>
  );
}
