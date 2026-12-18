import * as Sentry from "@sentry/nextjs";

interface FetchJsonOptions {
  /** Name reported to Sentry, e.g. the calling function. */
  source: string;
  /** Seconds Next.js may cache the response for. */
  revalidate?: number;
}

/**
 * The outcome of {@link fetchJsonResult}. A failure carries the response's
 * HTTP status, or `null` when there was none to read (a network error, or a
 * 200 whose body wasn't JSON).
 */
export type FetchJsonResult<T> = { ok: true; data: T } | { ok: false; status: number | null };

/**
 * Fetches and parses JSON from an external API, keeping the status of a
 * failure so callers can tell "not found" (404) from an outage.
 *
 * Reports exactly one error to Sentry for any failure.
 */
export async function fetchJsonResult<T>(
  url: string,
  { source, revalidate }: FetchJsonOptions,
): Promise<FetchJsonResult<T>> {
  let status: number | null = null;
  try {
    const response =
      revalidate === undefined
        ? await fetch(url)
        : await fetch(url, { next: { revalidate } });

    if (!response.ok) {
      status = response.status;
      throw new Error(`${url} responded with ${response.status}`);
    }

    return { ok: true, data: (await response.json()) as T };
  } catch (error) {
    Sentry.captureException(error, { extra: { source, url } });
    return { ok: false, status };
  }
}

/**
 * Fetches and parses JSON from an external API.
 *
 * Resolves to `null` on any failure (network error, non-OK status or an
 * unparsable body) and reports exactly one error to Sentry, so callers only
 * need to handle `null`.
 */
export async function fetchJson<T>(url: string, options: FetchJsonOptions): Promise<T | null> {
  const result = await fetchJsonResult<T>(url, options);
  return result.ok ? result.data : null;
}
