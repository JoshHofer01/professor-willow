// @vitest-environment node
import * as Sentry from "@sentry/nextjs";
import { ImageResponse } from "next/og";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { pngSize } from "@/test/png";
import { renderPreview } from "./previewImage";

// The renderer loads its own WebAssembly through fetch (as a data: URL) the
// first time it runs. These tests make no network requests, so let that through.
const realFetch = globalThis.fetch;
beforeEach(() => {
  vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).startsWith("data:")) return realFetch(input, init);
    throw new Error(`Unmocked fetch: ${String(input)}`);
  });
});

const card = (text: string) => <div style={{ display: "flex", width: "100%", height: "100%" }}>{text}</div>;
const CORRUPT_JPEG = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, ...Buffer.from("not a jpeg")]).toString("base64")}`;

describe("renderPreview", () => {
  it("returns the rendered PNG with ImageResponse's own headers", async () => {
    const response = await renderPreview(card("Charizard"), card("fallback"));
    const plain = new ImageResponse(card("Charizard"), { width: 1200, height: 630 });

    expect(pngSize(new Uint8Array(await response.arrayBuffer()))).toEqual({ width: 1200, height: 630 });
    expect(Object.fromEntries(response.headers)).toEqual(Object.fromEntries(plain.headers));
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it("draws the fallback, and reports it, when the card can't be rendered", async () => {
    const broken = (
      <div style={{ display: "flex" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Satori needs a plain <img>. */}
        <img src={CORRUPT_JPEG} alt="" width={100} height={100} />
      </div>
    );

    const response = await renderPreview(broken, card("fallback"));

    expect(pngSize(new Uint8Array(await response.arrayBuffer()))).toEqual({ width: 1200, height: 630 });
    expect(Sentry.captureException).toHaveBeenCalledWith(expect.any(Error), { extra: { source: "renderPreview" } });
  });
});
