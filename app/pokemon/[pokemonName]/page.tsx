import { AvailabilityPanel } from "@/components/PokemonGroup/AvailabilityPanel";
import { DexNavigation } from "@/components/PokemonGroup/DexNavigation";
import { EvolutionChain } from "@/components/PokemonGroup/EvolutionChain";
import { HundoCpTable } from "@/components/PokemonGroup/HundoCpTable";
import { MegaGigantamaxForms } from "@/components/PokemonGroup/MegaGigantamaxForms";
import {
  MovesDisplay,
  PokemonDisplay,
  PokemonTypeBadge,
  StatsDisplay,
} from "@/components/PokemonGroup/PokemonIdDisplays";
import { PokemonSection } from "@/components/PokemonGroup/PokemonSection";
import { ShinyBadge } from "@/components/PokemonGroup/ShinyBadge";
import { TypeEffectiveness } from "@/components/PokemonGroup/TypeEffectiveness";
import { availabilityFor, familyAvailability } from "@/utils/availability";
import { evolutionFamily } from "@/utils/evolutions";
import { getAvailabilitySources } from "@/utils/getAvailability";
import { getPokemonByName } from "@/utils/getPokemon";
import { isGigantamaxInMaxBattles } from "@/utils/getRaids";
import { fetchReleasedShinies } from "@/utils/getReleasedShinies";
import { dexNeighbours, pokemonHref } from "@/utils/pokedex";
import { distinctForms, distinctTypings, typeNames } from "@/utils/pokemonForms";
import { Metadata } from "next";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ pokemonName: string }> };

// Each page is built the first time it's visited and then cached. The
// lowest feed interval (events, 3 minutes) sets how often it's rebuilt.
export const revalidate = 180;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { pokemonName } = await params;
  const result = await getPokemonByName(pokemonName);

  if (!result) {
    return {
      title: "Not Found | ProfessorWillow",
      description: "Pokemon not found",
    };
  }

  const name = result.pokemon.names.English;
  const description = `${name} in Pokémon GO: where to find it right now, hundo CPs, weaknesses and evolutions.`;

  return {
    title: `${name} | ProfessorWillow`,
    description,
    keywords: ["pokemon go", "pokedex", name, `${name} hundo cp`, `${name} weakness`, "professor willow"],
    openGraph: {
      title: `${name} | ProfessorWillow`,
      description,
      type: "website",
      url: `https://professorwillow.me${pokemonHref(pokemonName)}`,
    },
    // No images here: they would override the generated opengraph-image,
    // which X also falls back to.
    twitter: { card: "summary_large_image", title: `${name} | ProfessorWillow`, description },
  };
}

const PokemonDetails = async ({ params }: Props) => {
  const { pokemonName } = await params;
  const result = await getPokemonByName(pokemonName);

  if (!result) {
    notFound();
  }

  const { pokemon } = result;
  const name = pokemon.names.English;

  const [sources, shinies] = await Promise.all([getAvailabilitySources(), fetchReleasedShinies()]);
  const forms = distinctForms(pokemon);
  const neighbours = dexNeighbours(pokemon.dexNr);
  const hasAlolanForm = forms.some((form) => form.name.startsWith("Alolan "));

  const eliteQuickMovesRecord = Array.isArray(pokemon.eliteQuickMoves) ? {} : pokemon.eliteQuickMoves;
  const eliteCinematicMovesRecord = Array.isArray(pokemon.eliteCinematicMoves) ? {} : pokemon.eliteCinematicMoves;

  return (
    <div className="container mx-auto flex max-w-250 flex-col gap-4 p-4">
      <DexNavigation {...neighbours} label="Pokédex navigation" />

      <header className="flex flex-wrap items-center justify-between gap-6 rounded-xl border bg-card p-4 sm:p-6">
        <div className="flex min-w-0 flex-[1_1_20rem] flex-col gap-2">
          <h1 className="text-4xl font-bold">{name ?? pokemon.id}</h1>
          <p className="text-sm text-muted-foreground">
            Dex #{pokemon.dexNr} • Gen {pokemon.generation}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {typeNames(pokemon).map((type) => (
              <PokemonTypeBadge key={type} type={type} />
            ))}
            <ShinyBadge released={shinies ? shinies.species.has(pokemon.dexNr) : null} />
            {hasAlolanForm && (
              <ShinyBadge label="Alolan shiny" released={shinies ? shinies.alolan.has(pokemon.dexNr) : null} />
            )}
          </div>
        </div>
        <PokemonDisplay pokemon={pokemon} />
      </header>

      <AvailabilityPanel
        availability={availabilityFor({ dexNr: pokemon.dexNr }, sources)}
        family={familyAvailability(pokemon.id, sources)}
      />

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        <HundoCpTable forms={forms} />
        <TypeEffectiveness typings={distinctTypings(forms)} />
      </div>

      <EvolutionChain stages={evolutionFamily(pokemon.id)} currentId={pokemon.id} />

      <MegaGigantamaxForms
        pokemon={pokemon}
        gigantamaxInMaxBattles={isGigantamaxInMaxBattles(pokemon.id, sources.maxBattles)}
      />

      <PokemonSection title="Stats and moves">
        <StatsDisplay pokemon={pokemon} />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <MovesDisplay type="Quick Moves" moves={pokemon.quickMoves} eliteMoves={eliteQuickMovesRecord} />
          <MovesDisplay type="Charged Moves" moves={pokemon.cinematicMoves} eliteMoves={eliteCinematicMovesRecord} />
        </div>
      </PokemonSection>

      <DexNavigation {...neighbours} label="Pokédex navigation, bottom of page" />
    </div>
  );
};

export default PokemonDetails;
