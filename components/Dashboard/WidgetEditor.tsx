"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, GripVertical, RotateCcw } from "lucide-react";
import { useEffect, useRef } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import {
  DashboardLayout,
  WIDGET_SIZE_NAMES,
  WidgetId,
  addWidget,
  hiddenWidgets,
  removeWidget,
} from "@/utils/dashboardLayout";
import { Button } from "../shadcn/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "../shadcn/sheet";
import { useDashboardEdit } from "./DashboardEditProvider";
import { announcements, layoutAfterDrag, screenReaderInstructions } from "./dashboardDrag";
import { WIDGETS } from "./widgetCatalog";

type CheckboxRefs = React.RefObject<Map<WidgetId, HTMLButtonElement>>;

/** Focuses the visible Customize button: the sidebar's on desktop, the floating one on phones. */
function returnFocusToCustomize() {
  const buttons = Array.from(document.querySelectorAll<HTMLElement>("[data-customize-button]"));
  const shown = buttons.find((button) => button.getClientRects().length > 0);
  (shown ?? buttons[0])?.focus();
}

interface RowProps {
  id: WidgetId;
  checked: boolean;
  /** Position on the dashboard, from 1; only for checked rows. */
  position?: number;
  onToggle: (id: WidgetId) => void;
  checkboxRefs: CheckboxRefs;
  handle?: React.ReactNode;
}

function RowBody({ id, checked, position, onToggle, checkboxRefs, handle }: RowProps) {
  const widget = WIDGETS[id];
  return (
    <>
      {handle}
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-primary/65 to-accent/65">
        <widget.icon aria-hidden="true" className="size-4 text-primary-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{widget.title}</p>
        <p className="text-xs text-muted-foreground">
          {checked ? `Position ${position} · ${WIDGET_SIZE_NAMES[widget.size]}` : widget.description}
        </p>
      </div>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={`Show ${widget.title} on the dashboard`}
        ref={(el) => {
          if (el) checkboxRefs.current.set(id, el);
          else checkboxRefs.current.delete(id);
        }}
        onClick={() => onToggle(id)}
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          checked ? "border-primary bg-primary text-primary-foreground" : "border-input hover:bg-nav-accent",
        )}
      >
        {checked && <Check aria-hidden="true" className="size-4" />}
      </button>
    </>
  );
}

const rowClass = "flex items-center gap-3 rounded-lg border bg-card p-2";

function SortableRow(props: RowProps) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } =
    useSortable({ id: props.id });
  const title = WIDGETS[props.id].title;
  return (
    <li
      ref={setNodeRef}
      data-editor-row={props.id}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(rowClass, isDragging && "relative z-10 shadow-lg")}
    >
      <RowBody
        {...props}
        handle={
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Reorder ${title}`}
            // Only the handle captures touch, so the panel still scrolls.
            className="shrink-0 cursor-grab touch-none rounded-md p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <GripVertical aria-hidden="true" className="size-4" />
          </button>
        }
      />
    </li>
  );
}

/**
 * The edit panel: every widget, ticked if it's on the dashboard. Ticked
 * ones show their position and can be dragged into a new order. Ticking
 * or unticking keeps the panel open.
 */
export function WidgetEditor({
  layout,
  available,
  onChange,
  onReset,
}: {
  layout: DashboardLayout;
  /** Widgets the page rendered, so they can be shown. */
  available: WidgetId[];
  onChange: (layout: DashboardLayout) => void;
  onReset: () => void;
}) {
  const { editing, dragging, closeEditor, setDragging } = useDashboardEdit();
  const isMobile = useIsMobile();
  const checkboxRefs = useRef(new Map<WidgetId, HTMLButtonElement>());
  const focusAfterToggle = useRef<WidgetId | null>(null);

  const visible = layout.order.filter((id) => available.includes(id));
  const hidden = hiddenWidgets(layout).filter((id) => available.includes(id));

  // A toggled row moves to the other list and remounts; keep focus on its box.
  useEffect(() => {
    const id = focusAfterToggle.current;
    if (!id) return;
    focusAfterToggle.current = null;
    checkboxRefs.current.get(id)?.focus();
  }, [layout]);

  const toggle = (id: WidgetId) => {
    const next = layout.order.includes(id) ? removeWidget(layout, id) : addWidget(layout, id);
    if (next === layout) return;
    focusAfterToggle.current = id;
    onChange(next);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = (event: DragEndEvent) => {
    setDragging(false);
    const next = layoutAfterDrag(layout, event);
    if (next !== layout) onChange(next);
  };

  return (
    <Sheet open={editing} onOpenChange={(open) => !open && closeEditor()} modal={false}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        className={cn(isMobile && "max-h-[60vh] rounded-t-xl")}
        // Non-modal: using the grid behind (dragging, remove badges) mustn't close the panel.
        onInteractOutside={(event) => event.preventDefault()}
        // Escape cancels a drag (dnd-kit) rather than leaving edit mode.
        onEscapeKeyDown={(event) => {
          if (dragging) event.preventDefault();
        }}
        // Opened from state, not a trigger, so send focus back to the
        // Customize button that's on screen (sidebar, or floating on phones).
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocusToCustomize();
        }}
      >
        <SheetHeader className="pb-0">
          <SheetTitle>Customize dashboard</SheetTitle>
          <SheetDescription>Drag to reorder. Tick a widget to show or hide it.</SheetDescription>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4">
          <section aria-labelledby="editor-visible" className="flex flex-col gap-2">
            <h3 id="editor-visible" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              On your dashboard ({visible.length})
            </h3>
            {/* Its own drag context, separate from the grid's. */}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              accessibility={{ announcements, screenReaderInstructions }}
              onDragStart={() => setDragging(true)}
              onDragCancel={() => setDragging(false)}
              onDragEnd={onDragEnd}
            >
              <SortableContext items={visible} strategy={verticalListSortingStrategy}>
                <ul className="flex flex-col gap-2">
                  {visible.map((id, i) => (
                    <SortableRow
                      key={id}
                      id={id}
                      checked
                      position={i + 1}
                      onToggle={toggle}
                      checkboxRefs={checkboxRefs}
                    />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
            {visible.length === 0 && (
              <p className="text-sm text-muted-foreground">Tick a widget below to add it.</p>
            )}
          </section>

          {hidden.length > 0 && (
            <section aria-labelledby="editor-hidden" className="flex flex-col gap-2 pb-2">
              <h3 id="editor-hidden" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Not on your dashboard
              </h3>
              <ul className="flex flex-col gap-2">
                {hidden.map((id) => (
                  <li key={id} data-editor-row={id} className={rowClass}>
                    <RowBody id={id} checked={false} onToggle={toggle} checkboxRefs={checkboxRefs} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <SheetFooter className="flex-row justify-between border-t">
          <Button variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw aria-hidden="true" />
            Reset to default
          </Button>
          <Button size="sm" onClick={closeEditor}>
            <Check aria-hidden="true" />
            Done
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
