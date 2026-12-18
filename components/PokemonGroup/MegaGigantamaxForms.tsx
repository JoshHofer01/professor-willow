import Image from "next/image";
import Link from "next/link";
import { MegaEvolution, PokemonData } from "@/interfaces/interfaces";
import { cpAt } from "@/utils/cp";
import { typeNames } from "@/utils/pokemonForms";
import { weServTransformURL } from "@/utils/weServTransform";
import { PokemonTypeBadge, formLabel } from "./PokemonIdDisplays";
import { PokemonSection } from "./PokemonSection";
import { DefensiveProfile } from "./TypeEffectiveness";

function FormImages({ name, image, shinyImage }: { name: string; image?: string; shinyImage?: string }) {
  return (
    <div className="flex justify-center gap-2">
      {[
        { alt: name, src: image },
        { alt: `Shiny ${name}`, src: shinyImage },
      ]
        .filter((variant): variant is { alt: string; src: string } => Boolean(variant.src))
        .map((variant) => (
          <Image
            key={variant.alt}
            src={weServTransformURL(variant.src, "pokedexImage")}
            alt={variant.alt}
            width={96}
            height={96}
            className="size-24 object-contain"
          />
        ))}
    </div>
  );
}

function MegaCard({ mega, baseName, baseTypes }: { mega: MegaEvolution; baseName: string; baseTypes: string[] }) {
  const types = typeNames(mega);
  const sameTyping = types.join("/") === baseTypes.join("/");
  const { attack, defense, stamina } = mega.stats;

  return (
    <article className="flex flex-col gap-3 rounded-lg bg-muted/60 p-4" aria-label={mega.names.English}>
      <FormImages name={mega.names.English} image={mega.assets?.image} shinyImage={mega.assets?.shinyImage} />
      <h3 className="text-lg font-semibold">{mega.names.English}</h3>
      <div className="flex gap-1.5">
        {types.map((type) => (
          <PokemonTypeBadge key={type} type={type} />
        ))}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted-foreground">Stats</dt>
        <dd>
          Attack {attack} · Defense {defense} · HP {stamina}
        </dd>
        {typeof mega.energyCost === "number" && (
          <>
            <dt className="text-muted-foreground">Mega Energy</dt>
            <dd>{mega.energyCost}</dd>
          </>
        )}
        <dt className="text-muted-foreground">Hundo CP</dt>
        <dd>
          {cpAt(mega.stats, 40)} (L40) · {cpAt(mega.stats, 50)} (L50), while Mega Evolved
        </dd>
      </dl>
      {sameTyping ? (
        <p className="text-sm text-muted-foreground">Same weaknesses as {baseName}.</p>
      ) : (
        <>
          <p className="text-sm font-semibold text-amber-400">Different weaknesses from {baseName}</p>
          <DefensiveProfile types={types} />
        </>
      )}
    </article>
  );
}

function GigantamaxCard({
  name,
  image,
  shinyImage,
  inMaxBattles,
}: {
  name: string;
  image: string;
  shinyImage?: string;
  inMaxBattles: boolean | null;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-lg bg-muted/60 p-4" aria-label={name}>
      <FormImages name={name} image={image} shinyImage={shinyImage} />
      <h3 className="text-lg font-semibold">{name}</h3>
      {inMaxBattles !== null && (
        <p className="text-sm text-muted-foreground">
          {inMaxBattles ? "In Max Battles right now." : "Not in Max Battles right now."}
        </p>
      )}
      <Link href="/battles" className="text-sm text-primary hover:underline underline-offset-4">
        Battle it in Max Battles
      </Link>
    </article>
  );
}

/** A Pokémon's Megas, as a list whether the API sends a record or []. */
export function megaForms(pokemon: PokemonData): MegaEvolution[] {
  const megas = pokemon.megaEvolutions;
  return megas && !Array.isArray(megas) ? Object.values(megas).filter((mega) => mega?.stats && mega.names) : [];
}

/**
 * A card for each Mega Evolution and for the Gigantamax form, when the
 * Pokémon has them. `gigantamaxInMaxBattles` is `null` when the Max Battle
 * feed is down, so the card doesn't guess.
 */
export function MegaGigantamaxForms({
  pokemon,
  gigantamaxInMaxBattles,
}: {
  pokemon: PokemonData;
  gigantamaxInMaxBattles: boolean | null;
}) {
  const name = pokemon.names.English;
  const megas = megaForms(pokemon);
  const gigantamax = pokemon.hasGigantamaxEvolution
    ? (pokemon.assetForms ?? []).find((asset) => asset.form === "GIGANTAMAX" && !asset.costume)
    : undefined;

  if (!megas.length && !gigantamax) return null;

  return (
    <PokemonSection title="Mega & Gigantamax forms">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {megas.map((mega) => (
          <MegaCard key={mega.id} mega={mega} baseName={name} baseTypes={typeNames(pokemon)} />
        ))}
        {gigantamax && (
          <GigantamaxCard
            name={formLabel("GIGANTAMAX", name)}
            image={gigantamax.image}
            shinyImage={gigantamax.shinyImage}
            inMaxBattles={gigantamaxInMaxBattles}
          />
        )}
      </div>
    </PokemonSection>
  );
}
