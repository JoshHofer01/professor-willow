import { RocketLineup } from "@/interfaces/interfaces";
import ErrorPage from "../ErrorPage";
import { PageKey } from "../PageKey";
import Image from "next/image";
import { RocketBrowser } from "./RocketBrowser";

/** Explains the tile highlight, sparkles and columns. */
function RocketKey() {
  return (
    <PageKey
      items={[
        {
          symbol: <span className="block h-6 w-5 rounded-sm border border-primary bg-primary/15" />,
          label: "Highlighted tile",
          meaning: "Can be caught after you win",
        },
        {
          symbol: <Image src="/GoldSparkles.png" width={16} height={16} alt="Gold sparkles" />,
          meaning: "Can be shiny",
        },
        {
          symbol: (
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">First → Third</span>
          ),
          meaning: "Battle order: they send out one Pokémon from each column",
        },
      ]}
    />
  );
}

/** The boss and leaders, then every grunt, with search and a type filter. Catchable Pokémon are highlighted. */
export function RocketLineupsDisplay({
  lineups,
}: {
  lineups: { leaders: RocketLineup[]; grunts: RocketLineup[] } | null;
}) {
  if (!lineups) return <ErrorPage />;

  return (
    <RocketBrowser lineups={lineups}>
      <RocketKey />
    </RocketBrowser>
  );
}
