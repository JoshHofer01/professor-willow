"use client";

import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Check, Pencil, Plus, RotateCcw } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDashboardHint } from "@/hooks/use-dashboard-hint";
import { useDashboardLayout } from "@/hooks/use-dashboard-layout";
import { safeGetItem } from "@/hooks/use-stored-string";
import { cn } from "@/lib/utils";
import {
  DashboardLayout,
  LAYOUT_STORAGE_KEY,
  WIDGET_SIZES,
  WidgetId,
  addWidget,
  hiddenWidgets,
  moveWidget,
  removeWidget,
} from "@/utils/dashboardLayout";
import { Button } from "../shadcn/button";
import { AddWidgetDialog } from "./AddWidgetDialog";
import { SortableWidget } from "./SortableWidget";
import { WIDGETS } from "./widgetCatalog";

/** The layout after a drag ends: the dragged widget moves to the one it was dropped on. */
export function layoutAfterDrag(layout: DashboardLayout, { active, over }: Pick<DragEndEvent, "active" | "over">) {
  if (!over || active.id === over.id) return layout;
  return moveWidget(layout, active.id as WidgetId, over.id as WidgetId);
}

const titleOf = (id: string | number) => WIDGETS[id as WidgetId]?.title ?? String(id);

// Read out to screen readers during keyboard and pointer drags.
const announcements: Announcements = {
  onDragStart: ({ active }) => `Picked up ${titleOf(active.id)}.`,
  onDragOver: ({ active, over }) =>
    over ? `${titleOf(active.id)} is over ${titleOf(over.id)}.` : `${titleOf(active.id)} is no longer over a widget.`,
  onDragEnd: ({ active, over }) =>
    over ? `${titleOf(active.id)} was dropped in place of ${titleOf(over.id)}.` : `${titleOf(active.id)} was dropped.`,
  onDragCancel: ({ active }) => `Moving ${titleOf(active.id)} was cancelled.`,
};

const screenReaderInstructions = {
  draggable:
    "To move a widget, press Space or Enter to pick it up. Use the arrow keys to move it, then press Space or Enter to drop it, or Escape to cancel.",
};

/**
 * The customizable dashboard: the server renders every widget, and this
 * shows the viewer's saved selection in their order, with an edit mode to
 * add, remove and rearrange them.
 */
export function DashboardGrid({ widgets }: { widgets: Partial<Record<WidgetId, React.ReactNode>> }) {
  const { layout, raw, setLayout, resetLayout } = useDashboardLayout();
  const { showHint, markSeen } = useDashboardHint();
  const [editing, setEditing] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  const visible = layout.order.filter((id) => widgets[id] !== undefined);
  const hidden = hiddenWidgets(layout).filter((id) => widgets[id] !== undefined);

  // Hydration renders the default layout (the server can't see storage).
  // Only drop the loading skeleton once the saved layout is on screen.
  useLayoutEffect(() => {
    if (raw === safeGetItem(LAYOUT_STORAGE_KEY)) {
      gridRef.current?.closest("[data-dashboard]")?.removeAttribute("data-pending");
    }
  }, [raw]);

  // After a removal, focus the next card's remove button (or the add tile),
  // so keyboard users keep their place.
  const focusAfterRemove = useRef<WidgetId | "add" | null>(null);
  const remove = (id: WidgetId) => {
    const i = visible.indexOf(id);
    focusAfterRemove.current = visible[i + 1] ?? visible[i - 1] ?? "add";
    setLayout(removeWidget(layout, id));
  };
  useEffect(() => {
    const target = focusAfterRemove.current;
    if (!target) return;
    focusAfterRemove.current = null;
    const selector =
      target === "add" ? "[data-add-widget]" : `[data-widget="${target}"] [aria-label^="Remove "]`;
    gridRef.current?.querySelector<HTMLElement>(selector)?.focus();
  }, [layout]);

  const startEditing = useCallback(() => {
    setEditing(true);
    markSeen();
  }, [markSeen]);

  // Escape leaves edit mode, unless it's cancelling a drag or closing the dialog.
  useEffect(() => {
    if (!editing) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || dragging || dialogOpen) return;
      setEditing(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editing, dragging, dialogOpen]);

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

      <div className="mb-4 flex min-h-9 items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {editing ? (
            <span className="hidden sm:inline">
              Drag cards to rearrange them, or use − to remove one.
            </span>
          ) : showHint ? (
            <>
              <span className="pointer-coarse:hidden">
                Make it yours: add Egg Pool, Team GO Rocket, Hundo CPs and more.
              </span>
              <span className="hidden pointer-coarse:inline">
                Tip: press and hold a card to customize your dashboard.
              </span>
            </>
          ) : null}
        </p>
        <div className="flex shrink-0 gap-2">
          {editing ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
                <Plus aria-hidden="true" />
                Add widget
              </Button>
              <Button variant="ghost" size="sm" onClick={resetLayout} aria-label="Reset to the default layout">
                <RotateCcw aria-hidden="true" />
                <span className="hidden sm:inline">Reset</span>
              </Button>
              <Button size="sm" onClick={() => setEditing(false)}>
                <Check aria-hidden="true" />
                Done
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={startEditing}>
              <Pencil aria-hidden="true" />
              Customize
            </Button>
          )}
        </div>
      </div>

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
              // Room for the floating Done button on phones.
              editing && "pb-20 sm:pb-0",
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
                onLongPress={startEditing}
              >
                {widgets[id]}
              </SortableWidget>
            ))}

            {editing && hidden.length > 0 && (
              <button
                type="button"
                data-add-widget
                onClick={() => setDialogOpen(true)}
                className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-muted-foreground transition-colors hover:bg-nav-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <Plus aria-hidden="true" className="size-6" />
                <span className="text-sm font-semibold">Add widget</span>
              </button>
            )}
          </div>
        </SortableContext>
      </DndContext>

      {editing && (
        <div className="fixed inset-x-0 bottom-4 z-20 mx-auto w-fit rounded-full border bg-nav p-1 shadow-lg sm:hidden">
          <Button className="rounded-full" onClick={() => setEditing(false)}>
            <Check aria-hidden="true" />
            Done
          </Button>
        </div>
      )}

      <AddWidgetDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        hidden={hidden}
        onAdd={(id) => {
          setLayout(addWidget(layout, id));
          setDialogOpen(false);
        }}
      />
    </div>
  );
}
