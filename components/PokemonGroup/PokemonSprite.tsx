import { cn } from "@/lib/utils";
import { weServTransformURL } from "@/utils/weServTransform";
import Image from "next/image";
import Link from "next/link";

/**
 * A Pokémon sprite, with the gold sparkles badge the research rewards use
 * when it can be shiny. With `href`, it links to that Pokédex page.
 */
export function PokemonSprite({
  name,
  image,
  canBeShiny = false,
  className,
  href,
}: {
  name: string;
  image: string;
  canBeShiny?: boolean;
  /** Size classes, e.g. "w-14 h-14". */
  className?: string;
  /** Pokédex page to link to. */
  href?: string | null;
}) {
  const content = (
    <>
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
    </>
  );

  return href ? (
    <Link
      href={href}
      className={cn(
        "relative block w-14 h-14 rounded-md transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
    >
      {content}
    </Link>
  ) : (
    <div className={cn("relative w-14 h-14", className)}>{content}</div>
  );
}
