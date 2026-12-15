import { cn } from "@/lib/utils";

export interface KeyItem {
  /** What appears on the page, e.g. an icon or a sample badge. */
  symbol: React.ReactNode;
  /** A name for the symbol, for screen readers, when it's only a picture. */
  label?: string;
  meaning: string;
}

/** The "Key" box explaining a page's icons and marks (Research, Rocket, Raids…). */
export function PageKey({ items, className }: { items: KeyItem[]; className?: string }) {
  return (
    <section aria-label="Key" className={cn("rounded-lg border bg-card px-4 py-3", className)}>
      <p aria-hidden="true" className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Key
      </p>
      <dl
        className={cn(
          "grid grid-cols-1 gap-3 text-sm",
          items.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2",
          items.length >= 4 && "lg:grid-cols-4",
        )}
      >
        {items.map((item) => (
          <div key={item.meaning} className="flex items-center gap-3">
            <dt className="flex shrink-0 items-center gap-1.5">
              {item.symbol}
              {item.label && <span className="sr-only">{item.label}</span>}
            </dt>
            <dd className="text-muted-foreground">{item.meaning}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
