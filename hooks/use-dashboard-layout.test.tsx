import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_LAYOUT,
  LAYOUT_STORAGE_KEY,
  addWidget,
  serializeLayout,
} from "@/utils/dashboardLayout";
import { useDashboardLayout } from "./use-dashboard-layout";

beforeEach(() => localStorage.clear());

const custom = { version: 1 as const, order: ["raids" as const, "eggs" as const], known: DEFAULT_LAYOUT.known };

describe("useDashboardLayout", () => {
  it("uses the default layout when nothing is saved", () => {
    const { result } = renderHook(() => useDashboardLayout());
    expect(result.current.layout).toEqual(DEFAULT_LAYOUT);
    expect(result.current.raw).toBeNull();
  });

  it("reads a saved layout", () => {
    localStorage.setItem(LAYOUT_STORAGE_KEY, serializeLayout(custom));
    const { result } = renderHook(() => useDashboardLayout());
    expect(result.current.layout.order).toEqual(["raids", "eggs"]);
  });

  it("ignores a corrupt saved layout", () => {
    localStorage.setItem(LAYOUT_STORAGE_KEY, "{oops");
    const { result } = renderHook(() => useDashboardLayout());
    expect(result.current.layout).toEqual(DEFAULT_LAYOUT);
  });

  it("saves changes and re-renders with them", () => {
    const { result } = renderHook(() => useDashboardLayout());
    act(() => result.current.setLayout(addWidget(DEFAULT_LAYOUT, "raids")));
    expect(result.current.layout.order.at(-1)).toBe("raids");
    expect(JSON.parse(localStorage.getItem(LAYOUT_STORAGE_KEY)!).order.at(-1)).toBe("raids");
  });

  it("doesn't store the default layout", () => {
    localStorage.setItem(LAYOUT_STORAGE_KEY, serializeLayout(custom));
    const { result } = renderHook(() => useDashboardLayout());
    act(() => result.current.setLayout(DEFAULT_LAYOUT));
    expect(localStorage.getItem(LAYOUT_STORAGE_KEY)).toBeNull();
  });

  it("resets to the default", () => {
    localStorage.setItem(LAYOUT_STORAGE_KEY, serializeLayout(custom));
    const { result } = renderHook(() => useDashboardLayout());
    act(() => result.current.resetLayout());
    expect(result.current.layout).toEqual(DEFAULT_LAYOUT);
    expect(localStorage.getItem(LAYOUT_STORAGE_KEY)).toBeNull();
  });

  it("keeps every hook on the page in sync", () => {
    const a = renderHook(() => useDashboardLayout());
    const b = renderHook(() => useDashboardLayout());
    act(() => a.result.current.setLayout(custom));
    expect(b.result.current.layout.order).toEqual(["raids", "eggs"]);
  });

  it("renders the default layout on the server", () => {
    localStorage.setItem(LAYOUT_STORAGE_KEY, serializeLayout(custom));
    function Probe() {
      return <span>{useDashboardLayout().layout.order.join(",")}</span>;
    }
    expect(renderToString(<Probe />)).toContain(DEFAULT_LAYOUT.order.join(","));
  });
});
