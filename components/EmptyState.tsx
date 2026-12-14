import { cn } from "@/lib/utils";

/**
 * "Nothing here right now", in the site's empty-state style (as on the
 * Boosted Shinies card). For a feed that loaded but is empty; a failed
 * feed shows ErrorPage instead.
 */
export function EmptyState({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center justify-center min-h-18 px-2 bg-linear-to-b from-foreground/10 to-card rounded-lg",
        className,
      )}
    >
      <span className="text-md sm:text-lg font-semibold text-center">{children}</span>
    </div>
  );
}
