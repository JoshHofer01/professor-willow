import { ImageResponse } from "next/og";
import { PokemonPreview, SitePreview } from "@/components/PreviewCards";
import { getPkmnImgUrl } from "@/utils/getPkmnImgUrl";
import { getPokemonByName } from "@/utils/getPokemon";
import { fetchImageDataUrl, pokemonCard } from "@/utils/previewCards";
import { renderPreview } from "@/utils/previewImage";

export const alt = "Pokémon GO Pokédex card from ProfessorWillow";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Built the first time each Pokémon's preview is requested, then cached
// for a day: its numbers only change with game updates.
export const revalidate = 86400;

export async function generateStaticParams() {
  return [];
}

/**
 * The link-preview image for a Pokémon's page. An unknown Pokémon gets the
 * site's own card; an API outage throws, so the last good image is kept.
 */
export default async function Image({ params }: { params: Promise<{ pokemonName: string }> }) {
  const { pokemonName } = await params;
  const result = await getPokemonByName(pokemonName);
  if (!result) return new ImageResponse(<SitePreview />, size);

  const card = pokemonCard(result.pokemon);
  const art = await fetchImageDataUrl(getPkmnImgUrl(result.pokemon.dexNr), 86400);
  if (!art) return new ImageResponse(<PokemonPreview card={card} art={null} />, size);
  // A corrupt image would fail the whole render, so fall back to the card without it.
  return renderPreview(<PokemonPreview card={card} art={art} />, <PokemonPreview card={card} art={null} />);
}
