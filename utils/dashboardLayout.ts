/** Every widget the dashboard can show. */
export const WIDGET_IDS = [
  "live-events",
  "upcoming",
  "welcome",
  "boosted-shinies",
  "raids",
  "discord",
  "dev-log",
  "this-week",
  "spotlight",
  "hundo",
  "eggs",
  "rocket",
  "promo-codes",
] as const;

export type WidgetId = (typeof WIDGET_IDS)[number];

/**
 * Named widget sizes on the dashboard grid
 * (1 column → sm:2 → xl:3 → 2xl:4). Full class strings so Tailwind sees them.
 */
export const WIDGET_SIZES = {
  /** One cell. */
  sm: "",
  /** One cell, full width on tablets. */
  md: "md:col-span-2 lg:col-span-1",
  /** One column, three rows tall. */
  lg: "row-span-3",
  /** The hero: two columns, and two rows where the layout has room. */
  xl: "md:col-span-2 md:row-span-2 xl:row-span-1 2xl:row-span-2",
} as const;

export type WidgetSize = keyof typeof WIDGET_SIZES;

/** Size names shown in the dashboard editor. */
export const WIDGET_SIZE_NAMES: Record<WidgetSize, string> = {
  sm: "Small",
  md: "Medium",
  lg: "Large",
  xl: "Extra large",
};

/**
 * The layout new visitors (and anyone who hasn't customized) see. The
 * other widgets are a tick away in the editor.
 */
export const DEFAULT_ORDER: readonly WidgetId[] = [
  "this-week",
  "live-events",
  "hundo",
  "eggs",
  "rocket",
  "spotlight",
  "dev-log",
];

export const LAYOUT_STORAGE_KEY = "pw:dashboard-layout";

export interface DashboardLayout {
  version: 1;
  /** Visible widgets, in order. */
  order: WidgetId[];
  /**
   * Every widget that existed when the layout was saved. A default widget
   * missing from it shipped later, so it's added; one the user removed is not.
   */
  known: WidgetId[];
}

export const DEFAULT_LAYOUT: DashboardLayout = {
  version: 1,
  order: [...DEFAULT_ORDER],
  known: [...WIDGET_IDS],
};

function isWidgetId(value: unknown): value is WidgetId {
  return typeof value === "string" && (WIDGET_IDS as readonly string[]).includes(value);
}

function uniqueIds(value: unknown): WidgetId[] {
  return Array.isArray(value) ? [...new Set(value.filter(isWidgetId))] : [];
}

/** A valid layout from anything read back from storage. */
export function sanitizeLayout(value: unknown): DashboardLayout {
  if (typeof value !== "object" || value === null) return DEFAULT_LAYOUT;
  const saved = value as Partial<DashboardLayout>;
  if (saved.version !== 1 || !Array.isArray(saved.order)) return DEFAULT_LAYOUT;

  const order = uniqueIds(saved.order);
  const known = new Set(uniqueIds(saved.known));
  const shippedSince = DEFAULT_ORDER.filter((id) => !known.has(id) && !order.includes(id));

  return { version: 1, order: [...order, ...shippedSince], known: [...WIDGET_IDS] };
}

/** The layout stored under {@link LAYOUT_STORAGE_KEY}; `null` means the default. */
export function parseLayout(raw: string | null): DashboardLayout {
  if (raw === null) return DEFAULT_LAYOUT;
  try {
    return sanitizeLayout(JSON.parse(raw));
  } catch {
    return DEFAULT_LAYOUT;
  }
}

export function serializeLayout(layout: DashboardLayout) {
  return JSON.stringify({ version: 1, order: layout.order, known: layout.known });
}

export function isDefaultLayout(layout: DashboardLayout) {
  return (
    layout.order.length === DEFAULT_ORDER.length &&
    layout.order.every((id, i) => id === DEFAULT_ORDER[i])
  );
}

/** Moves `activeId` to where `overId` is, shifting the widgets between. */
export function moveWidget(layout: DashboardLayout, activeId: WidgetId, overId: WidgetId) {
  const from = layout.order.indexOf(activeId);
  const to = layout.order.indexOf(overId);
  if (from === -1 || to === -1 || from === to) return layout;

  const order = [...layout.order];
  order.splice(to, 0, ...order.splice(from, 1));
  return { ...layout, order };
}

export function removeWidget(layout: DashboardLayout, id: WidgetId) {
  return layout.order.includes(id)
    ? { ...layout, order: layout.order.filter((widget) => widget !== id) }
    : layout;
}

/** Adds a widget at the end, where it can't move the others. */
export function addWidget(layout: DashboardLayout, id: WidgetId) {
  return layout.order.includes(id) ? layout : { ...layout, order: [...layout.order, id] };
}

/** Widgets not on the dashboard, in catalogue order. */
export function hiddenWidgets(layout: DashboardLayout): WidgetId[] {
  return WIDGET_IDS.filter((id) => !layout.order.includes(id));
}
