import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { HINT_STORAGE_KEY, useDashboardHint } from "./use-dashboard-hint";

beforeEach(() => localStorage.clear());

describe("useDashboardHint", () => {
  it("shows the hint to someone who hasn't opened edit mode", () => {
    const { result } = renderHook(() => useDashboardHint());
    expect(result.current.showHint).toBe(true);
  });

  it("hides the hint once seen, and remembers it", () => {
    const { result } = renderHook(() => useDashboardHint());
    act(() => result.current.markSeen());
    expect(result.current.showHint).toBe(false);
    expect(localStorage.getItem(HINT_STORAGE_KEY)).toBe("1");

    const again = renderHook(() => useDashboardHint());
    expect(again.result.current.showHint).toBe(false);
  });

  it("never renders the hint on the server", () => {
    function Probe() {
      return <span>{useDashboardHint().showHint ? "hint" : "none"}</span>;
    }
    expect(renderToString(<Probe />)).toContain("none");
  });
});
