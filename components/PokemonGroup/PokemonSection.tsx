import { cn } from "@/lib/utils";

/** A titled card on a Pokémon's page; its heading names the section for assistive technology. */
export function PokemonSection({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  const id = `section-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <section
      aria-labelledby={id}
      className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground sm:p-6", className)}
    >
      <h2 id={id} className="text-xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}
