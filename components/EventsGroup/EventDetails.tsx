import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import Image from "next/image";
import Link from "next/link";
import EventTypeBadge from "./EventTypeBadge";
import { LocalDateTime, UpcomingAddToCalendar } from "../ClientComponents/LocalDateTime";
import { cn } from "@/lib/utils";
import { weServTransformURL } from "@/utils/weServTransform";
import { GameEvent } from "@/interfaces/interfaces";

const EventDetails = ({ event }: { event: GameEvent }) => {
  return (
    <div className="container mx-auto px-4 py-8 flex flex-col">
      <div className="pb-6">
        <Image
          src={weServTransformURL(event.image, "eventDetailsImage")}
          alt={event.name}
          width={1000}
          height={700}
          className="max-h-112.5 w-full object-contain rounded-lg"
          loading="eager"
        />
      </div>

      <Card className="overflow-hidden mx-auto">
        <div className={cn("flex mx-auto w-full justify-center")}>
          <EventTypeBadge
            eventType={event.eventType}
            eventHeading={event.heading}
          />
        </div>
        <CardHeader className="grid-cols-1 md:grid-cols-2">
          <CardTitle className="pt-2 md:pt-4 text-2xl">{event.name}</CardTitle>
          <CardDescription className="md:pt-4 md:flex-1 md:ml-auto">
            <UpcomingAddToCalendar event={event} />
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 py-4">
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="font-medium">Starts:</p>
                <p><LocalDateTime value={event.start} /></p>
              </div>
              <div>
                <p className="font-medium">Ends:</p>
                <p><LocalDateTime value={event.end} /></p>
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col items-start space-y-4 py-4 border-t">
          <div className="text-sm text-muted-foreground">
            <div className="flex-col">
              <h3 className="text-base font-semibold pb-2 text-foreground">
                LeekDuck may contain more information about {event.name}
              </h3>
              <p>
                For additional details, dates, and region-specific information,
                please visit the{" "}
                <Link
                  href={event.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline underline-offset-4 text-primary"
                >
                  official LeekDuck event page.
                </Link>
              </p>
            </div>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};

export default EventDetails;
