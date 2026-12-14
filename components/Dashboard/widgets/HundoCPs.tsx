import { CloudSun } from "lucide-react";
import { getRaids } from "@/utils/getRaids";
import { hundoRows } from "@/utils/dashboardWidgets";
import { bossKey } from "../../RaidsGroup/BossCard";
import { PokemonSprite } from "../../PokemonGroup/PokemonSprite";
import { WidgetEmptyState } from "./WidgetEmptyState";

/** Perfect-IV catch CPs for the current Tier 5 and Mega raid bosses. */
export async function HundoCPs() {
  const raids = await getRaids();
  if (!raids) return <WidgetEmptyState>Raid data is unavailable</WidgetEmptyState>;

  const tiers = [
    { label: "Tier 5", rows: hundoRows(raids.tier5, bossKey) },
    { label: "Mega", rows: hundoRows(raids.mega, bossKey) },
  ].filter((tier) => tier.rows.length);

  if (!tiers.length) return <WidgetEmptyState>No raid bosses right now</WidgetEmptyState>;

  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Perfect IV catch CP for each raid boss</caption>
      <thead>
        <tr className="text-xs text-muted-foreground">
          <th scope="col" className="text-left font-normal">Boss</th>
          <th scope="col" className="text-right font-normal">100% CP</th>
          <th scope="col" className="text-right font-normal">
            <span className="inline-flex items-center gap-1">
              <CloudSun aria-hidden="true" className="size-3.5" />
              Boosted
            </span>
          </th>
        </tr>
      </thead>
      {tiers.map((tier) => (
        <tbody key={tier.label}>
          <tr>
            <th scope="rowgroup" colSpan={3} className="pt-3 pb-1 text-left text-xs font-semibold text-primary">
              {tier.label}
            </th>
          </tr>
          {tier.rows.map((row) => (
            <tr key={row.key} className="border-t">
              <th scope="row" className="py-1 text-left font-semibold">
                <span className="flex items-center gap-2">
                  <PokemonSprite name="" image={row.image} className="w-8 h-8 shrink-0" />
                  <span className="truncate">{row.name}</span>
                </span>
              </th>
              <td className="py-1 text-right font-mono">{row.cp}</td>
              <td className="py-1 text-right font-mono">{row.boostedCp}</td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}
