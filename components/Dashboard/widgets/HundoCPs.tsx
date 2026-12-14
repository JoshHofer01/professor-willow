import { CloudSun } from "lucide-react";
import Link from "next/link";
import { getRaids } from "@/utils/getRaids";
import { findPokemonById, pokemonHref } from "@/utils/pokedex";
import { hundoRows } from "@/utils/dashboardWidgets";
import { bossKey } from "../../RaidsGroup/BossCard";
import { PokemonSprite } from "../../PokemonGroup/PokemonSprite";
import { EmptyState } from "../../EmptyState";

/** Perfect-IV catch CPs for the current Tier 5 and Mega raid bosses. */
export async function HundoCPs() {
  const raids = await getRaids();
  if (!raids) return <EmptyState>Raid data is unavailable</EmptyState>;

  const tiers = [
    { label: "Tier 5", rows: hundoRows(raids.tier5, bossKey) },
    { label: "Mega", rows: hundoRows(raids.mega, bossKey) },
  ].filter((tier) => tier.rows.length);

  if (!tiers.length) return <EmptyState>No raid bosses right now</EmptyState>;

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
                {findPokemonById(row.id) ? (
                  <Link
                    href={pokemonHref(row.id)}
                    className="flex items-center gap-2 rounded-md hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <PokemonSprite name="" image={row.image} className="w-8 h-8 shrink-0" />
                    <span className="truncate">{row.name}</span>
                  </Link>
                ) : (
                  <span className="flex items-center gap-2">
                    <PokemonSprite name="" image={row.image} className="w-8 h-8 shrink-0" />
                    <span className="truncate">{row.name}</span>
                  </span>
                )}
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
