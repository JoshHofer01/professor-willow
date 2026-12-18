import { cpRows } from "@/utils/cp";
import { PokemonForm } from "@/utils/pokemonForms";
import { PokemonSection } from "./PokemonSection";

function CpTable({ form, caption }: { form: PokemonForm; caption: string }) {
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="text-xs text-muted-foreground">
          <th scope="col" className="w-[58%] py-2 text-left font-normal">Where it&apos;s from</th>
          <th scope="col" className="w-[14%] py-2 text-left font-normal">Level</th>
          <th scope="col" className="w-[28%] py-2 text-right font-normal">CP</th>
        </tr>
      </thead>
      <tbody>
        {cpRows(form.stats).map((row) => (
          <tr key={row.level} className="border-t">
            <th scope="row" className="py-2 text-left font-medium">{row.label}</th>
            <td className="py-2">{row.level}</td>
            <td className="py-2 text-right font-mono">
              {row.min === null ? row.max : `${row.min}–${row.max}`}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Hundo CPs at the levels players meet a Pokémon, one table per form with its own stats. */
export function HundoCpTable({ forms }: { forms: PokemonForm[] }) {
  const labelled = forms.length > 1;
  return (
    <PokemonSection title="Hundo CPs">
      {forms.map((form) => (
        <div key={form.key} className="flex flex-col gap-1">
          {labelled && <h3 className="text-sm font-semibold text-primary">{form.name}</h3>}
          <CpTable form={form} caption={`Perfect IV CP for ${form.name} at each level`} />
        </div>
      ))}
      <p className="text-xs text-muted-foreground">
        Ranges run from 10/10/10, the lowest IVs research, raids and eggs give, up to a perfect 15/15/15.
      </p>
    </PokemonSection>
  );
}
