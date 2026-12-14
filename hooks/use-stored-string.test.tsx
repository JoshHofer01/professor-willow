import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { safeGetItem, useStoredString, writeStoredString } from "./use-stored-string";

beforeEach(() => localStorage.clear());

describe("safeGetItem / writeStoredString", () => {
  it("reads, writes and removes values", () => {
    expect(writeStoredString("k", "v")).toBe(true);
    expect(safeGetItem("k")).toBe("v");
    expect(writeStoredString("k", null)).toBe(true);
    expect(safeGetItem("k")).toBeNull();
  });

  it("returns null when storage throws on read", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    expect(safeGetItem("k")).toBeNull();
  });

  it("reports failure when storage throws on write, but keeps the value for this visit", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    expect(writeStoredString("k", "v")).toBe(false);
    expect(safeGetItem("k")).toBe("v");

    // Once storage works again, a successful write replaces the in-memory value.
    setItem.mockRestore();
    expect(writeStoredString("k", null)).toBe(true);
    expect(safeGetItem("k")).toBeNull();
  });

  it("keeps working when storage is blocked entirely", () => {
    const block = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    const spies = [
      vi.spyOn(Storage.prototype, "getItem").mockImplementation(block),
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(block),
      vi.spyOn(Storage.prototype, "removeItem").mockImplementation(block),
    ];
    const { result } = renderHook(() => useStoredString("blocked"));
    act(() => {
      writeStoredString("blocked", "layout");
    });
    expect(result.current).toBe("layout");

    spies.forEach((spy) => spy.mockRestore());
    writeStoredString("blocked", null);
  });
});

describe("useStoredString", () => {
  it("returns the stored value", () => {
    localStorage.setItem("k", "saved");
    const { result } = renderHook(() => useStoredString("k"));
    expect(result.current).toBe("saved");
  });

  it("updates when this tab writes", () => {
    const { result } = renderHook(() => useStoredString("k"));
    expect(result.current).toBeNull();
    act(() => {
      writeStoredString("k", "new");
    });
    expect(result.current).toBe("new");
  });

  it("updates when another tab writes", () => {
    const { result } = renderHook(() => useStoredString("k"));
    act(() => {
      localStorage.setItem("k", "from another tab");
      window.dispatchEvent(new StorageEvent("storage", { key: "k" }));
    });
    expect(result.current).toBe("from another tab");
  });

  it("is null on the server even when a value is stored", () => {
    localStorage.setItem("k", "saved");
    function Probe() {
      return <span>{String(useStoredString("k"))}</span>;
    }
    expect(renderToString(<Probe />)).toContain("null");
  });

  it("keeps the same snapshot between renders, so it can't loop", () => {
    localStorage.setItem("k", "saved");
    let renders = 0;
    renderHook(() => {
      renders += 1;
      return useStoredString("k");
    });
    expect(renders).toBeLessThan(5);
  });
});
