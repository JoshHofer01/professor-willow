import { cn } from "@/lib/utils";
import { weServTransformURL } from "@/utils/weServTransform";
import Image from "next/image";

/**
 * A Pokémon sprite, with the gold sparkles badge the research rewards use
 * when it can be shiny.
 */
export function PokemonSprite({
  name,
  image,
  canBeShiny = false,
  className,
}: {
  name: string;
  image: string;
  canBeShiny?: boolean;
  /** Size classes, e.g. "w-14 h-14". */
  className?: string;
}) {
  return (
    <div className={cn("relative w-14 h-14", className)}>
      <Image
        src={weServTransformURL(image, "pokedexImage")}
        alt={name}
        fill
        sizes="80px"
        className="object-contain"
      />
      {canBeShiny && (
        <div className="absolute top-0 right-0 z-6 rounded-sm bg-background/80 p-0.5">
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
  );
}
