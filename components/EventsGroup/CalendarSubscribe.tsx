import { CALENDAR_FEEDS, calendarUrl } from "@/utils/calendar";
import { Button } from "../shadcn/button";
import { CopyLinkButton } from "./CopyLinkButton";

/** The address calendar apps subscribe to: webcal:// opens Apple Calendar and Outlook. */
export function webcalUrl(feed: string) {
  return calendarUrl(feed).replace(/^https:/, "webcal:");
}

/** Google Calendar's "add by URL" page for a feed. */
export function googleCalendarUrl(feed: string) {
  return `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcalUrl(feed))}`;
}

/**
 * Calendar feeds to subscribe to once: new and changed events then show up
 * in the player's own calendar by themselves.
 */
export function CalendarSubscribe() {
  return (
    <section
      aria-labelledby="calendar-subscribe"
      className="mb-12 flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground sm:p-6"
    >
      <h2 id="calendar-subscribe" className="text-2xl font-bold">
        Subscribe to events
      </h2>
      <p className="text-sm text-muted-foreground">
        Add a feed to your calendar once and new events appear on their own. Times follow your own time zone, like the
        game. Google Calendar can take up to a day to show changes. Seasons, GO Passes and long research are left out.
      </p>
      <ul className="flex flex-col divide-y">
        {Object.entries(CALENDAR_FEEDS).map(([feed, { title, description }]) => (
          <li key={feed} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <div className="min-w-0 flex-[1_1_16rem]">
              <p className="font-semibold">{title}</p>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <a href={webcalUrl(feed)} aria-label={`Subscribe to ${title} in Apple Calendar or Outlook`}>
                  Apple &amp; Outlook
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a
                  href={googleCalendarUrl(feed)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Subscribe to ${title} in Google Calendar`}
                >
                  Google Calendar
                </a>
              </Button>
              <CopyLinkButton url={calendarUrl(feed)} label={title} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
