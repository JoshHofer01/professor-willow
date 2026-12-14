import type { Announcements, DragEndEvent } from "@dnd-kit/core";
import { DashboardLayout, WidgetId, moveWidget } from "@/utils/dashboardLayout";
import { WIDGETS } from "./widgetCatalog";

/** The layout after a drag ends: the dragged widget moves to the one it was dropped on. */
export function layoutAfterDrag(
  layout: DashboardLayout,
  { active, over }: Pick<DragEndEvent, "active" | "over">,
) {
  if (!over || active.id === over.id) return layout;
  return moveWidget(layout, active.id as WidgetId, over.id as WidgetId);
}

const titleOf = (id: string | number) => WIDGETS[id as WidgetId]?.title ?? String(id);

/** Read out to screen readers during drags, in the grid and the editor's list. */
export const announcements: Announcements = {
  onDragStart: ({ active }) => `Picked up ${titleOf(active.id)}.`,
  onDragOver: ({ active, over }) =>
    over
      ? `${titleOf(active.id)} is over ${titleOf(over.id)}.`
      : `${titleOf(active.id)} is no longer over a widget.`,
  onDragEnd: ({ active, over }) =>
    over
      ? `${titleOf(active.id)} was dropped in place of ${titleOf(over.id)}.`
      : `${titleOf(active.id)} was dropped.`,
  onDragCancel: ({ active }) => `Moving ${titleOf(active.id)} was cancelled.`,
};

export const screenReaderInstructions = {
  draggable:
    "To move a widget, press Space or Enter to pick it up. Use the arrow keys to move it, then press Space or Enter to drop it, or Escape to cancel.",
};
