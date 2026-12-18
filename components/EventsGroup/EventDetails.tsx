import { Card, CardContent, CardDescription, CardHeader } from "@/components/shadcn/card";
import Image from "next/image";
import Link from "next/link";
import EventTypeBadge from "./EventTypeBadge";
import { LocalDateTime, UpcomingAddToCalendar } from "../ClientComponents/LocalDateTime";
import { PokemonSection } from "../PokemonGroup/PokemonSection";
import { PokemonSprite } from "../PokemonGroup/PokemonSprite";
import { weServTransformURL } from "@/utils/weServTransform";
import { EventContent, EventPokemon } from "@/utils/eventContent";
import { GameEvent } from "@/interfaces/interfaces";

function PokemonTile({ pokemon }: { pokemon: EventPokemon }) {
  return (
    <li className="flex w-24 flex-col items-center gap-1 text-center">
      {pokemon.image ? (
        <PokemonSprite
          name={pokemon.name}
          image={pokemon.image}
          canBeShiny={pokemon.canBeShiny}
          href={pokemon.href}
          className="size-16"
        />
      ) : (
        <span aria-hidden="true" className="size-16 rounded-md bg-muted" />
      )}
      <span className="text-xs">{pokemon.name}</span>
    </li>
  );
}

/**
 * An event's page: its banner, dates and Add to Calendar, then LeekDuck's
 * summary, bonuses and the Pokémon in each part of the event.
 */
const EventDetails = ({ event, content }: { event: GameEvent; content: EventContent }) => {
  return (
    <div className="container mx-auto flex max-w-250 flex-col gap-4 px-4 py-8">
      <Image
        src={weServTransformURL(event.image, "eventDetailsImage")}
        alt={event.name}
        width={1000}
        height={700}
        className="max-h-112.5 w-full object-contain rounded-lg"
        loading="eager"
      />

      <Card className="overflow-hidden">
        <div className="flex mx-auto w-full justify-center">
          <EventTypeBadge eventType={event.eventType} eventHeading={event.heading} />
        </div>
        <CardHeader className="grid-cols-1 md:grid-cols-2">
          <h1 className="pt-2 text-2xl font-semibold leading-none md:pt-4">{event.name}</h1>
          <CardDescription className="md:pt-4 md:flex-1 md:ml-auto">
            <UpcomingAddToCalendar event={event} />
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 py-4">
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
          {content.description.map((paragraph, index) => (
            <p key={index} className="text-sm text-muted-foreground">
              {paragraph}
            </p>
          ))}
        </CardContent>
      </Card>

      {content.bonuses.length > 0 && (
        <PokemonSection title="Bonuses">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {content.bonuses.map((bonus, index) => (
              <li key={`${index}|${bonus}`}>{bonus}</li>
            ))}
          </ul>
        </PokemonSection>
      )}

      {content.sections.map((section) => (
        <PokemonSection key={section.key} title={section.title}>
          <ul className="flex flex-wrap gap-3" aria-label={section.title}>
            {section.pokemon.map((pokemon, index) => (
              <PokemonTile key={`${index}|${pokemon.name}|${pokemon.image}`} pokemon={pokemon} />
            ))}
          </ul>
        </PokemonSection>
      ))}

      <p className="text-xs text-muted-foreground">
        Source:{" "}
        <Link
          href={event.link}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline underline-offset-4 text-primary"
        >
          LeekDuck
        </Link>
      </p>
    </div>
  );
};

export default EventDetails;
