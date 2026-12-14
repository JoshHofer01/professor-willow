"use client";

import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { LayoutGrid } from "lucide-react";
import type React from "react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { useDashboardHint } from "@/hooks/use-dashboard-hint";
import { useDashboardLayout } from "@/hooks/use-dashboard-layout";
import { safeGetItem } from "@/hooks/use-stored-string";
import { cn } from "@/lib/utils";
import { LAYOUT_STORAGE_KEY, WIDGET_IDS, WIDGET_SIZES, WidgetId, removeWidget } from "@/utils/dashboardLayout";
import { Button } from "../shadcn/button";
import { useDashboardEdit } from "./DashboardEditProvider";
import { SortableWidget } from "./SortableWidget";
import { WidgetEditor } from "./WidgetEditor";
import { announcements, layoutAfterDrag, screenReaderInstructions } from "./dashboardDrag";
import { WIDGETS } from "./widgetCatalog";

/** Set on <html> by app/layout.tsx while a saved layout loads. */
export const PENDING_ATTRIBUTE = "data-dashboard-pending";

/**
 * The customizable dashboard: the server renders every widget, and this
 * shows the viewer's saved selection in their order. Edit mode (from the
 * sidebar's Customize button, the floating one on phones, or holding a
 * card) wiggles the cards and opens the editor panel.
 */
export function DashboardGrid({ widgets }: { widgets: Partial<Record<WidgetId, React.ReactNode>> }) {
  const { layout, raw, setLayout, resetLayout } = useDashboardLayout();
  const { showHint } = useDashboardHint();
  const { editing, openEditor, setDragging } = useDashboardEdit();
  const gridRef = useRef<HTMLDivElement>(null);

  const available = WIDGET_IDS.filter((id) => widgets[id] !== undefined);
  const visible = layout.order.filter((id) => widgets[id] !== undefined);

  // Hydration renders the default layout (the server can't see storage).
  // Only drop the loading skeleton once the saved layout is on screen.
  useLayoutEffect(() => {
    if (raw === safeGetItem(LAYOUT_STORAGE_KEY)) {
      document.documentElement.removeAttribute(PENDING_ATTRIBUTE);
    }
  }, [raw]);

  // After a removal, focus the next card's remove button so keyboard users keep their place.
  const focusAfterRemove = useRef<WidgetId | null>(null);
  const remove = (id: WidgetId) => {
    const i = visible.indexOf(id);
    focusAfterRemove.current = visible[i + 1] ?? visible[i - 1] ?? null;
    setLayout(removeWidget(layout, id));
  };
  useEffect(() => {
    const target = focusAfterRemove.current;
    if (!target) return;
    focusAfterRemove.current = null;
    gridRef.current
      ?.querySelector<HTMLElement>(`[data-widget="${target}"] [aria-label^="Remove "]`)
      ?.focus();
  }, [layout]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // A hold before dragging, so swipes still scroll the page while editing.
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = (event: DragEndEvent) => {
    setDragging(false);
    const next = layoutAfterDrag(layout, event);
    if (next !== layout) setLayout(next);
  };

  return (
    <div ref={gridRef}>
      <h1 className="sr-only">Dashboard</h1>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        accessibility={{ announcements, screenReaderInstructions }}
        onDragStart={() => setDragging(true)}
        onDragCancel={() => setDragging(false)}
        onDragEnd={onDragEnd}
      >
        <SortableContext items={visible} strategy={rectSortingStrategy}>
          <div
            className={cn(
              "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 md:gap-6",
              // Phones: room to scroll every card clear of the bottom sheet
              // (editing) or the floating Customize button (not editing).
              editing ? "pb-[60vh] md:pb-0" : "pb-16 md:pb-0",
            )}
          >
            {visible.map((id, index) => (
              <SortableWidget
                key={id}
                id={id}
                title={WIDGETS[id].title}
                className={cn(WIDGET_SIZES[WIDGETS[id].size], WIDGETS[id].fitClassName)}
                editing={editing}
                index={index}
                onRemove={remove}
                onLongPress={openEditor}
              >
                {widgets[id]}
              </SortableWidget>
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {/* Phones: the sidebar (with its Customize button) is hidden, so float one instead. */}
      {!editing && (
        <Button
          data-customize-button
          // The badge is decorative, so name the button in full while it shows.
          aria-label={showHint ? "Customize (new)" : undefined}
          onClick={openEditor}
          className="fixed right-4 bottom-4 z-20 rounded-full shadow-lg md:hidden"
          // The badge is pinned to the corner, so it never widens the button.
        >
          <LayoutGrid aria-hidden="true" />
          Customize
          {showHint && (
            <>
              <span
                aria-hidden="true"
                className="absolute -top-2 -right-2 rounded-full bg-accent px-1.5 text-[10px] font-bold uppercase text-accent-foreground shadow"
              >
                New
              </span>
            </>
          )}
        </Button>
      )}

      <WidgetEditor layout={layout} available={available} onChange={setLayout} onReset={resetLayout} />
    </div>
  );
}
