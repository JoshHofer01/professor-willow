import { CALENDAR_FEEDS, buildCalendar } from "@/utils/calendar";
import { fetchEvents } from "@/utils/getEvents";

/**
 * A subscribable iCalendar feed, e.g. /calendar/community-days.ics.
 *
 * Rendered on each request (GET handlers are dynamic by default): the
 * events fetch is already cached for 3 minutes, so a calendar app's poll
 * only rebuilds some text. Shared caches such as Cloudflare may keep it
 * for an hour.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ feed: string }> }) {
  const { feed } = await params;
  if (!Object.hasOwn(CALENDAR_FEEDS, feed)) {
    return new Response("No such calendar feed.", { status: 404 });
  }

  const events = await fetchEvents();
  if (!events) {
    // Never an empty calendar: subscribers' apps would delete every event.
    // A 503 makes them keep what they have and try again later.
    return new Response("Events are unavailable right now. Try again later.", {
      status: 503,
      headers: { "Retry-After": "3600", "Cache-Control": "no-store" },
    });
  }

  return new Response(buildCalendar(events, feed, new Date()), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${feed}"`,
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
