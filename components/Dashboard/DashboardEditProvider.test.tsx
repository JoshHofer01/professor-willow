import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { HINT_STORAGE_KEY } from "@/hooks/use-dashboard-hint";
import { setPathname } from "@/test/mocks/navigation";
import { DashboardEditProvider, useDashboardEdit } from "./DashboardEditProvider";

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <DashboardEditProvider>{children}</DashboardEditProvider>
);

beforeEach(() => localStorage.clear());

describe("DashboardEditProvider", () => {
  it("opens and closes the editor", () => {
    const { result } = renderHook(() => useDashboardEdit(), { wrapper });
    expect(result.current.editing).toBe(false);
    act(() => result.current.openEditor());
    expect(result.current.editing).toBe(true);
    act(() => result.current.closeEditor());
    expect(result.current.editing).toBe(false);
  });

  it("marks the Customize hint as seen when the editor opens", () => {
    const { result } = renderHook(() => useDashboardEdit(), { wrapper });
    act(() => result.current.openEditor());
    expect(localStorage.getItem(HINT_STORAGE_KEY)).toBe("1");
  });

  it("clears an unfinished drag when the editor closes", () => {
    const { result } = renderHook(() => useDashboardEdit(), { wrapper });
    act(() => {
      result.current.openEditor();
      result.current.setDragging(true);
    });
    act(() => result.current.closeEditor());
    expect(result.current.dragging).toBe(false);
  });

  it("closes the editor when leaving the dashboard", () => {
    const { result, rerender } = renderHook(() => useDashboardEdit(), { wrapper });
    act(() => {
      result.current.openEditor();
      result.current.setDragging(true);
    });
    setPathname("/raids");
    rerender();
    expect(result.current.editing).toBe(false);
    expect(result.current.dragging).toBe(false);
  });

  it("stays open while on the dashboard", () => {
    const { result, rerender } = renderHook(() => useDashboardEdit(), { wrapper });
    act(() => result.current.openEditor());
    rerender();
    expect(result.current.editing).toBe(true);
  });

  it("has a harmless default without the provider", () => {
    const { result } = renderHook(() => useDashboardEdit());
    expect(result.current.editing).toBe(false);
    expect(() => result.current.openEditor()).not.toThrow();
  });
});
