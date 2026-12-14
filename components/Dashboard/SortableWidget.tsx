"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Minus } from "lucide-react";
import type React from "react";
import { useLongPress } from "@/hooks/use-long-press";
import { cn } from "@/lib/utils";
import type { WidgetId } from "@/utils/dashboardLayout";
import { Button } from "../shadcn/button";
import { Skeleton } from "../shadcn/skeleton";

interface SortableWidgetProps {
  id: WidgetId;
  title: string;
  /** Grid span classes from the widget's size. */
  className: string;
  editing: boolean;
  /** Alternates the wiggle so neighbouring cards don't move in step. */
  index: number;
  onRemove: (id: WidgetId) => void;
  onLongPress: () => void;
  children: React.ReactNode;
}

/**
 * One dashboard grid cell. While editing, it wiggles, can be dragged, and
 * shows a remove badge; its contents are inert so links and carousels
 * inside can't be used by accident.
 */
export function SortableWidget({
  id,
  title,
  className,
  editing,
  index,
  onRemove,
  onLongPress,
  children,
}: SortableWidgetProps) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled: !editing });
  const longPress = useLongPress(onLongPress, { enabled: !editing });

  return (
    <div
      ref={setNodeRef}
      data-widget={id}
      // Translate only: the sorting strategy also scales, which would
      // stretch cards of different sizes.
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "relative max-w-5xl",
        // A widget can ask for two columns when its content grows.
        "sm:has-data-[widget-span=wide]:col-span-2",
        className,
        // Above every remove badge while it moves.
        isDragging && "z-30 opacity-80",
      )}
    >
      {/* A sibling of the drag handle, so the two buttons don't nest. */}
      {editing && (
        <Button
          variant="destructive"
          size="icon-sm"
          className="absolute -top-2 -left-2 z-20 rounded-full shadow-md"
          aria-label={`Remove ${title}`}
          onClick={() => onRemove(id)}
        >
          <Minus aria-hidden="true" />
        </Button>
      )}
      <div
        ref={editing ? setActivatorNodeRef : undefined}
        {...(editing
          ? { ...attributes, ...listeners, "aria-label": `Move ${title}` }
          : longPress)}
        className={cn(
          "h-full rounded-xl pointer-coarse:select-none [-webkit-touch-callout:none]",
          editing &&
            "cursor-grab touch-manipulation outline-2 outline-dashed outline-offset-2 outline-primary/60 focus-visible:outline-solid focus-visible:outline-ring",
        )}
      >
        <div
          inert={editing}
          data-widget-content
          className={cn(
            "relative h-full",
            editing && "animate-wiggle motion-reduce:animate-none",
            editing && index % 2 === 1 && "[animation-delay:-0.15s]",
          )}
        >
          {children}
          {/* Shown instead of the content while a saved layout loads (see globals.css). */}
          <div
            data-widget-skeleton
            aria-hidden="true"
            className="invisible absolute inset-0 flex flex-col gap-4 rounded-xl border bg-card p-6"
          >
            <Skeleton className="h-5 w-2/5" />
            <Skeleton className="w-full flex-1 bg-accent/15" />
          </div>
        </div>
      </div>
    </div>
  );
}
