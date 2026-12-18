/** A real 1×1 PNG (one opaque red pixel), for image fetches in tests. */
export const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==",
  "base64",
);

/** A Response serving TINY_PNG with the given content type. */
export function pngResponse(contentType = "image/png") {
  return new Response(TINY_PNG, { headers: { "Content-Type": contentType } });
}

/** Reads a PNG's signature and IHDR size; throws if the bytes aren't a PNG. */
export function pngSize(bytes: Uint8Array) {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!signature.every((byte, i) => bytes[i] === byte)) throw new Error("Not a PNG");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}
