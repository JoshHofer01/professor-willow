import { ImageResponse } from "next/og";
import { EventPreview, SitePreview } from "@/components/PreviewCards";
import { findEvent } from "@/utils/getEvents";
import { eventCard, fetchImageDataUrl } from "@/utils/previewCards";
import { renderPreview } from "@/utils/previewImage";

export const alt = "Pokémon GO event card from ProfessorWillow";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Built on first request and cached; the events feed's 3 minutes sets the interval.
export const revalidate = 180;

export async function generateStaticParams() {
  return [];
}

/**
 * The link-preview image for an event's page. An unknown event gets the
 * site's own card; an events outage throws, so the last good image is kept.
 */
export default async function Image({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const event = await findEvent(eventId);
  if (!event) return new ImageResponse(<SitePreview />, size);

  const card = eventCard(event);
  const banner = await fetchImageDataUrl(event.image, 86400);
  if (!banner) return new ImageResponse(<EventPreview card={card} banner={null} />, size);
  // A corrupt banner would fail the whole render, so fall back to the card without it.
  return renderPreview(<EventPreview card={card} banner={banner} />, <EventPreview card={card} banner={null} />);
}
