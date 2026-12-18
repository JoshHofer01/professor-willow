// @vitest-environment node
import { describe, expect, it } from "vitest";
import { formatCountdown } from "./countdown";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("formatCountdown", () => {
  it.each([
    [3 * DAY + 4 * HOUR + 59 * MINUTE, "3 d 4 h"],
    [DAY, "1 d 0 h"],
    [5 * HOUR + 20 * MINUTE + 30_000, "5 h 20 m"],
    [HOUR, "1 h 0 m"],
    [12 * MINUTE, "12 m"],
    [30_000, "0 m"],
    [-5 * MINUTE, "0 m"],
  ])("writes %d ms as %s", (ms, text) => {
    expect(formatCountdown(ms)).toBe(text);
  });
});
