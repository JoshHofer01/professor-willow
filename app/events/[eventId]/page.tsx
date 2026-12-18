import EventDetails from "@/components/EventsGroup/EventDetails";
import { eventContent, metaDescription } from "@/utils/eventContent";
import { fetchEvents } from "@/utils/getEvents";
import { getLeakDuckEvents } from "@/utils/leakDuck";
import { Metadata } from "next";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{ eventId: string }>;
};

// Built the first time each event is visited, then cached for 3 minutes
// (the events feed's interval).
export const revalidate = 180;

export async function generateStaticParams() {
  return [];
}

/**
 * The event with this id, or `null` if the feed doesn't have it. Throws
 * when the feed is down, so an outage never looks like a missing event:
 * Next.js keeps serving the last good page instead.
 */
async function findEvent(eventId: string) {
  const events = await fetchEvents();
  if (!events) throw new Error("Events feed unavailable");
  return events.find((e) => e.eventID === eventId) ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { eventId } = await params;
  const event = await findEvent(eventId);

  if (!event)
    return {
      title: "Not Found | ProfessorWillow",
      description: "Event not found",
    };

  const content = eventContent(event, await getLeakDuckEvents());
  const description = metaDescription(content.description) ?? `Learn about ${event.name} event in Pokemon GO!`;

  return {
    title: `${event.name} | ProfessorWillow`,
    description,
    openGraph: {
      title: `${event.name} | ProfessorWillow`,
      description,
      type: "website",
      url: `https://professorwillow.me/events/${event.eventID}`,
    },
  };
}

const EventPage = async ({ params }: Props) => {
  const { eventId } = await params;
  const event = await findEvent(eventId);

  if (!event) {
    notFound();
  }

  // leak-duck adds the details; without it the page still has the basics.
  const content = eventContent(event, await getLeakDuckEvents());
  return <EventDetails event={event} content={content} />;
};
export default EventPage;
