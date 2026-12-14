import { GameEvent, LeakDuckEvent } from "@/interfaces/interfaces";
import { getBoostedShinies } from "@/utils/boostedShinies";
import { LiveShiniesDisplay } from "../ClientComponents/LiveShiniesDisplay";

export const BoostedShinies = ({
  events,
  leakDuck,
}: {
  events: GameEvent[];
  leakDuck: LeakDuckEvent[] | null;
}) => {
  return <LiveShiniesDisplay boostedShinies={getBoostedShinies(events, { leakDuck })} />;
};
