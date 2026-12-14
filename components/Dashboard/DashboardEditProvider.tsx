"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useDashboardHint } from "@/hooks/use-dashboard-hint";

interface DashboardEdit {
  /** Whether the dashboard is in edit mode (wiggling cards, editor panel open). */
  editing: boolean;
  /** Whether a widget is being dragged, in the grid or the editor's list. */
  dragging: boolean;
  openEditor: () => void;
  closeEditor: () => void;
  setDragging: (dragging: boolean) => void;
}

// A harmless default, so components that read it work without the provider (e.g. in tests).
const DashboardEditContext = createContext<DashboardEdit>({
  editing: false,
  dragging: false,
  openEditor: () => {},
  closeEditor: () => {},
  setDragging: () => {},
});

export const useDashboardEdit = () => useContext(DashboardEditContext);

/**
 * Edit-mode state for the dashboard, shared by the sidebar's Customize
 * button (in the layout) and the dashboard itself (in the page).
 */
export function DashboardEditProvider({ children }: { children: React.ReactNode }) {
  const [editing, setEditing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const { markSeen } = useDashboardHint();
  const pathname = usePathname();

  const openEditor = useCallback(() => {
    setEditing(true);
    markSeen();
  }, [markSeen]);

  // Also clears `dragging`, so a drag cut short can't leave Escape blocked.
  const closeEditor = useCallback(() => {
    setEditing(false);
    setDragging(false);
  }, []);

  // Leaving the dashboard ends edit mode. Adjusted during render when the
  // path changes (React's pattern for state that follows a changing value).
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    if (pathname !== "/") {
      setEditing(false);
      setDragging(false);
    }
  }

  const value = useMemo(
    () => ({ editing, dragging, openEditor, closeEditor, setDragging }),
    [editing, dragging, openEditor, closeEditor],
  );
  return <DashboardEditContext.Provider value={value}>{children}</DashboardEditContext.Provider>;
}
