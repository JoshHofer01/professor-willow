// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  DEFAULT_LAYOUT,
  DEFAULT_ORDER,
  DashboardLayout,
  WIDGET_IDS,
  WIDGET_SIZES,
  WidgetId,
  addWidget,
  hiddenWidgets,
  isDefaultLayout,
  moveWidget,
  parseLayout,
  removeWidget,
  sanitizeLayout,
  serializeLayout,
} from "./dashboardLayout";

const layout = (order: WidgetId[], known: WidgetId[] = [...WIDGET_IDS]): DashboardLayout => ({
  version: 1,
  order,
  known,
});

describe("WIDGET_SIZES", () => {
  it("keeps the exact classes the original dashboard used", () => {
    expect(WIDGET_SIZES).toEqual({
      sm: "",
      md: "md:col-span-2 lg:col-span-1",
      lg: "row-span-3",
      xl: "md:col-span-2 md:row-span-2 xl:row-span-1 2xl:row-span-2",
    });
  });
});

describe("DEFAULT_ORDER", () => {
  it("starts with the original seven widgets in their original order", () => {
    expect(DEFAULT_ORDER.slice(0, 7)).toEqual([
      "live-events",
      "upcoming",
      "welcome",
      "boosted-shinies",
      "raids",
      "discord",
      "dev-log",
    ]);
  });

  it("only lists known widgets, once each", () => {
    expect(new Set(DEFAULT_ORDER).size).toBe(DEFAULT_ORDER.length);
    for (const id of DEFAULT_ORDER) expect(WIDGET_IDS).toContain(id);
  });
});

describe("sanitizeLayout", () => {
  it("falls back to the default for anything that isn't a saved layout", () => {
    for (const value of [null, undefined, 42, "x", [], {}, { version: 2, order: [] }, { version: 1 }]) {
      expect(sanitizeLayout(value)).toEqual(DEFAULT_LAYOUT);
    }
  });

  it("keeps a valid saved order", () => {
    const saved = layout(["raids", "eggs", "welcome"]);
    expect(sanitizeLayout(saved).order).toEqual(["raids", "eggs", "welcome"]);
  });

  it("drops unknown and duplicate ids", () => {
    const saved = { version: 1, order: ["raids", "nope", 7, "raids", "eggs"], known: WIDGET_IDS };
    expect(sanitizeLayout(saved).order).toEqual(["raids", "eggs"]);
  });

  it("adds default widgets that shipped after the layout was saved", () => {
    const known = WIDGET_IDS.filter((id) => id !== "spotlight");
    const saved = layout(["raids", "welcome"], known);
    expect(sanitizeLayout(saved).order).toEqual(["raids", "welcome", "spotlight"]);
  });

  it("doesn't bring back default widgets the user removed", () => {
    const saved = layout(["raids", "welcome"]);
    expect(sanitizeLayout(saved).order).toEqual(["raids", "welcome"]);
  });

  it("doesn't add new non-default widgets", () => {
    const known = WIDGET_IDS.filter((id) => id !== "hundo");
    expect(sanitizeLayout(layout(["raids"], known)).order).toEqual(["raids"]);
  });

  it("treats a layout without `known` as knowing nothing", () => {
    const sanitized = sanitizeLayout({ version: 1, order: ["raids"] });
    expect(sanitized.order).toEqual(["raids", ...DEFAULT_ORDER.filter((id) => id !== "raids")]);
  });

  it("marks every current widget as known", () => {
    expect(sanitizeLayout(layout(["raids"], [])).known).toEqual([...WIDGET_IDS]);
  });
});

describe("parseLayout / serializeLayout", () => {
  it("round-trips a layout", () => {
    const saved = layout(["eggs", "raids", "live-events"]);
    expect(parseLayout(serializeLayout(saved))).toEqual(saved);
  });

  it("treats a missing value as the default", () => {
    expect(parseLayout(null)).toEqual(DEFAULT_LAYOUT);
  });

  it("treats corrupt JSON as the default", () => {
    expect(parseLayout("{not json")).toEqual(DEFAULT_LAYOUT);
    expect(parseLayout("")).toEqual(DEFAULT_LAYOUT);
  });
});

describe("isDefaultLayout", () => {
  it("is true only for the default order", () => {
    expect(isDefaultLayout(DEFAULT_LAYOUT)).toBe(true);
    expect(isDefaultLayout(layout([...DEFAULT_ORDER].reverse()))).toBe(false);
    expect(isDefaultLayout(layout(DEFAULT_ORDER.slice(1)))).toBe(false);
    expect(isDefaultLayout(layout([...DEFAULT_ORDER, "eggs"]))).toBe(false);
  });
});

describe("moveWidget", () => {
  const start = layout(["live-events", "upcoming", "welcome", "raids"]);

  it("moves a widget forward", () => {
    expect(moveWidget(start, "live-events", "welcome").order).toEqual([
      "upcoming",
      "welcome",
      "live-events",
      "raids",
    ]);
  });

  it("moves a widget back", () => {
    expect(moveWidget(start, "raids", "upcoming").order).toEqual([
      "live-events",
      "raids",
      "upcoming",
      "welcome",
    ]);
  });

  it("returns the same layout for no-op or unknown moves", () => {
    expect(moveWidget(start, "raids", "raids")).toBe(start);
    expect(moveWidget(start, "eggs", "raids")).toBe(start);
    expect(moveWidget(start, "raids", "eggs")).toBe(start);
  });

  it("doesn't mutate the original layout", () => {
    moveWidget(start, "live-events", "raids");
    expect(start.order).toEqual(["live-events", "upcoming", "welcome", "raids"]);
  });
});

describe("removeWidget / addWidget / hiddenWidgets", () => {
  it("removes a widget and lists it as hidden", () => {
    const removed = removeWidget(DEFAULT_LAYOUT, "welcome");
    expect(removed.order).not.toContain("welcome");
    expect(hiddenWidgets(removed)).toContain("welcome");
  });

  it("adds a widget at the end", () => {
    const added = addWidget(DEFAULT_LAYOUT, "eggs");
    expect(added.order.at(-1)).toBe("eggs");
    expect(hiddenWidgets(added)).not.toContain("eggs");
  });

  it("ignores adding a visible widget or removing a hidden one", () => {
    expect(addWidget(DEFAULT_LAYOUT, "raids")).toBe(DEFAULT_LAYOUT);
    expect(removeWidget(DEFAULT_LAYOUT, "eggs")).toBe(DEFAULT_LAYOUT);
  });

  it("hides the non-default widgets by default, in catalogue order", () => {
    expect(hiddenWidgets(DEFAULT_LAYOUT)).toEqual(["hundo", "eggs", "rocket", "promo-codes"]);
  });
});
