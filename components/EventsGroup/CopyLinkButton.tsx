"use client";

import { useEffect, useState } from "react";
import { Button } from "../shadcn/button";

/** Copies a link, says so for 2 seconds, and tells screen readers whether it worked. */
export function CopyLinkButton({ url, label }: { url: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      // navigator.clipboard is missing outside secure contexts, which throws here too.
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={copy} aria-label={`Copy the ${label} calendar link`}>
        {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : "Copy link"}
      </Button>
      <span role="status" className="sr-only">
        {state === "copied" ? `${label} calendar link copied` : state === "failed" ? "Couldn't copy the link" : ""}
      </span>
    </>
  );
}
