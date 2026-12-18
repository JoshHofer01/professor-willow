import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { PokemonDataMin } from "@/interfaces/interfaces";
import { getPkmnImgUrl } from "@/utils/getPkmnImgUrl";
import { pokemonHref } from "@/utils/pokedex";
import { weServTransformURL } from "@/utils/weServTransform";

function DexLink({ pokemon, direction }: { pokemon: PokemonDataMin; direction: "prev" | "next" }) {
  const isNext = direction === "next";
  const Chevron = isNext ? ChevronRight : ChevronLeft;
  return (
    <Link
      href={pokemonHref(pokemon.id)}
      rel={direction}
      aria-label={`${isNext ? "Next" : "Previous"} Pokémon: #${pokemon.dexNr} ${pokemon.name}`}
      className={cn(
        "flex min-h-14 min-w-0 max-w-full items-center gap-1.5 rounded-xl border bg-card px-2.5 py-1.5 sm:gap-2 sm:px-3 transition-colors hover:bg-accent/15 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        isNext ? "flex-row-reverse justify-self-end text-right" : "justify-self-start",
      )}
    >
      <Chevron aria-hidden="true" className="size-5 shrink-0" />
      <Image
        src={weServTransformURL(getPkmnImgUrl(pokemon.dexNr), "pokedexImage")}
        alt=""
        width={44}
        height={44}
        className="size-9 shrink-0 object-contain sm:size-11"
      />
      <span className="flex min-w-0 flex-col">
        <span className="text-xs text-muted-foreground">#{pokemon.dexNr}</span>
        <span className="truncate text-sm font-semibold">{pokemon.name}</span>
      </span>
    </Link>
  );
}

/**
 * Large links to the previous and next Pokémon by dex number. Neighbours
 * come from the local index, so gaps in the API (e.g. #902) are skipped.
 */
export function DexNavigation({
  previous,
  next,
  label,
}: {
  previous: PokemonDataMin | null;
  next: PokemonDataMin | null;
  /** Names the landmark; the page shows two, so each needs its own. */
  label: string;
}) {
  if (!previous && !next) return null;
  return (
    // Two columns, so both links stay on one row even on a phone.
    <nav aria-label={label} className="grid grid-cols-2 gap-3">
      {previous ? <DexLink pokemon={previous} direction="prev" /> : <span />}
      {next && <DexLink pokemon={next} direction="next" />}
    </nav>
  );
}
