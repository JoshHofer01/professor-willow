/** The dashboard's empty state, matching the Boosted Shinies card. */
export function WidgetEmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-center h-18 bg-linear-to-b from-foreground/10 to-card rounded-lg">
      <span className="text-md sm:text-lg px-1 font-semibold text-center">{children}</span>
    </div>
  );
}
