"use client";

import { Plus } from "lucide-react";
import type { WidgetId } from "@/utils/dashboardLayout";
import { Button } from "../shadcn/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../shadcn/dialog";
import { WIDGETS } from "./widgetCatalog";

export function AddWidgetDialog({
  open,
  onOpenChange,
  hidden,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Widgets not on the dashboard. */
  hidden: WidgetId[];
  onAdd: (id: WidgetId) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add a widget</DialogTitle>
          <DialogDescription>
            New widgets go at the end of your dashboard. Drag them wherever you like.
          </DialogDescription>
        </DialogHeader>
        {hidden.length ? (
          <ul className="flex flex-col gap-2 max-h-[60vh] overflow-y-auto">
            {hidden.map((id) => {
              const widget = WIDGETS[id];
              return (
                <li key={id} className="flex items-center gap-3 rounded-lg border p-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-primary/65 to-accent/65">
                    <widget.icon aria-hidden="true" className="size-5 text-primary-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm">{widget.title}</p>
                    <p className="text-xs text-muted-foreground">{widget.description}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onAdd(id)}
                    aria-label={`Add ${widget.title}`}
                  >
                    <Plus aria-hidden="true" />
                    Add
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Every widget is already on your dashboard.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
