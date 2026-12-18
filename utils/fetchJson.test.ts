// @vitest-environment node
import * as Sentry from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import { json, mockFetch } from "@/test/mockFetch";
import { fetchJson, fetchJsonResult } from "./fetchJson";

const URL = "https://api.example.test/data.json";

describe("fetchJson", () => {
  it("returns the parsed body", async () => {
    mockFetch({ [URL]: json({ hello: "world" }) });
    await expect(fetchJson(URL, { source: "test" })).resolves.toEqual({ hello: "world" });
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it("passes revalidate through to Next's fetch cache", async () => {
    const stub = mockFetch({ [URL]: json({}) });
    await fetchJson(URL, { source: "test", revalidate: 600 });
    expect(stub).toHaveBeenCalledWith(URL, { next: { revalidate: 600 } });
  });

  it("doesn't pass cache options when revalidate isn't set", async () => {
    const stub = mockFetch({ [URL]: json({}) });
    await fetchJson(URL, { source: "test" });
    expect(stub).toHaveBeenCalledWith(URL);
  });

  it.each([
    ["a non-OK response", () => json({ error: true }, { status: 500 })],
    ["an unparsable body", () => new Response("<html>")],
    ["a network failure", () => new TypeError("fetch failed")],
  ])("returns null and reports one error for %s", async (_, response) => {
    mockFetch({ [URL]: response });

    await expect(fetchJson(URL, { source: "getThing" })).resolves.toBeNull();

    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException).toHaveBeenCalledWith(expect.any(Error), {
      extra: { source: "getThing", url: URL },
    });
  });
});

describe("fetchJsonResult", () => {
  it("returns the parsed body as ok", async () => {
    mockFetch({ [URL]: json({ hello: "world" }) });
    await expect(fetchJsonResult(URL, { source: "test" })).resolves.toEqual({
      ok: true,
      data: { hello: "world" },
    });
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it("passes revalidate through to Next's fetch cache", async () => {
    const stub = mockFetch({ [URL]: json({}) });
    await fetchJsonResult(URL, { source: "test", revalidate: 86_400 });
    expect(stub).toHaveBeenCalledWith(URL, { next: { revalidate: 86_400 } });
  });

  it.each([
    [404, () => new Response("Not found", { status: 404 })],
    [500, () => json({ error: true }, { status: 500 })],
    [503, () => new Response("Unavailable", { status: 503 })],
  ])("keeps the status of a %i response so callers can tell it apart", async (status, response) => {
    mockFetch({ [URL]: response });
    await expect(fetchJsonResult(URL, { source: "test" })).resolves.toEqual({ ok: false, status });
  });

  it.each([
    ["a network failure", () => new TypeError("fetch failed")],
    ["a 200 whose body isn't JSON", () => new Response("<html>")],
  ])("has no status for %s", async (_, response) => {
    mockFetch({ [URL]: response });
    await expect(fetchJsonResult(URL, { source: "test" })).resolves.toEqual({ ok: false, status: null });
  });

  it("reports each failure to Sentry exactly once, with its source", async () => {
    mockFetch({ [URL]: new Response("Not found", { status: 404 }) });
    await fetchJsonResult(URL, { source: "getThing" });
    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException).toHaveBeenCalledWith(expect.any(Error), {
      extra: { source: "getThing", url: URL },
    });
  });
});
