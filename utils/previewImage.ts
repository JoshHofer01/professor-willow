import * as Sentry from "@sentry/nextjs";
import { ImageResponse } from "next/og";
import type { ReactElement } from "react";

const SIZE = { width: 1200, height: 630 };

/**
 * Renders a link-preview card that includes a fetched image. The renderer
 * only fails once its output is read, and a corrupt image would fail the
 * whole route, so the card is rendered here and, if that fails, drawn
 * again without the image (`fallback`).
 */
export async function renderPreview(card: ReactElement, fallback: ReactElement): Promise<Response> {
  try {
    const rendered = new ImageResponse(card, SIZE);
    const png = await rendered.arrayBuffer();
    // Same headers as an unread ImageResponse, so both paths are cached alike.
    return new Response(png, { headers: rendered.headers });
  } catch (error) {
    Sentry.captureException(error, { extra: { source: "renderPreview" } });
    return new ImageResponse(fallback, SIZE);
  }
}
