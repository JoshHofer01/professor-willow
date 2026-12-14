"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";
import { GameEvent } from "@/interfaces/interfaces";
import { useNow } from "@/hooks/use-now";
import { activePromoCodes } from "@/utils/dashboardWidgets";
import { Button } from "../../shadcn/button";
import { Skeleton } from "../../shadcn/skeleton";
import { WidgetEmptyState } from "./WidgetEmptyState";

/** Niantic's official page for redeeming promo codes. */
export const REDEEM_URL = "https://store.pokemongo.com/offer-redemption";

function CodeRow({ code, eventName }: { code: string; eventName: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <li className="flex items-center gap-2 rounded-lg border p-2">
      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-sm font-semibold">{code}</p>
        <p className="truncate text-xs text-muted-foreground">{eventName}</p>
      </div>
      <Button variant="outline" size="sm" onClick={copy} aria-label={`Copy code ${code}`}>
        {status === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        <span aria-live="polite">
          {status === "copied" ? "Copied" : status === "failed" ? "Copy failed" : "Copy"}
        </span>
      </Button>
    </li>
  );
}

/** Promo codes from current and upcoming events, with copy buttons. */
export function PromoCodes({ events }: { events: GameEvent[] }) {
  const now = useNow();
  const codes = useMemo(() => (now ? activePromoCodes(events, now) : null), [events, now]);

  if (!codes) return <Skeleton className="h-14 w-full" />;

  return (
    <div className="flex flex-col gap-3">
      {codes.length ? (
        <ul className="flex flex-col gap-2">
          {codes.map(({ code, event }) => (
            <CodeRow key={code} code={code} eventName={event.name} />
          ))}
        </ul>
      ) : (
        <WidgetEmptyState>No promo codes right now</WidgetEmptyState>
      )}
      <Button variant="ghost" size="sm" asChild className="self-end">
        <a href={REDEEM_URL} target="_blank" rel="noopener noreferrer">
          Redeem on the Pokémon GO Web Store
          <ExternalLink aria-hidden="true" />
        </a>
      </Button>
    </div>
  );
}
