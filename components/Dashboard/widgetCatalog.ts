import {
  CalendarDays,
  CalendarRange,
  Egg,
  Hand,
  Heart,
  MessageCircle,
  NotebookPen,
  Rocket,
  Sparkles,
  Swords,
  Target,
  Ticket,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { WidgetId, WidgetSize } from "@/utils/dashboardLayout";

export interface WidgetInfo {
  title: string;
  /** Shown in the Add widget dialog. */
  description: string;
  icon: LucideIcon;
  size: WidgetSize;
  /** Extra classes that fit this widget into the default layout. */
  fitClassName?: string;
}

/** What each dashboard widget is, for the grid and the Add widget dialog. */
export const WIDGETS: Record<WidgetId, WidgetInfo> = {
  "live-events": {
    title: "Live Events",
    description: "A carousel of every event happening right now.",
    icon: CalendarDays,
    size: "xl",
    // One row tall on the widest screens, so it sits level with This Week
    // and Hundo CPs in the default layout instead of stretching.
    fitClassName: "2xl:row-span-1",
  },
  upcoming: {
    title: "Happening soon!",
    description: "The next five events, with countdowns.",
    icon: CalendarRange,
    size: "md",
  },
  welcome: {
    title: "Welcome to ProfessorWillow",
    description: "A short introduction to the site.",
    icon: Hand,
    size: "sm",
  },
  "boosted-shinies": {
    title: "Boosted Shinies",
    description: "Pokémon with boosted shiny odds right now. Grows with the list.",
    icon: Sparkles,
    size: "sm",
  },
  raids: {
    title: "Current Raid Bosses",
    description: "Every raid boss by tier, with weather boosts.",
    icon: Swords,
    size: "lg",
  },
  discord: {
    title: "Discord",
    description: "Join the ProfessorWillow community server.",
    icon: MessageCircle,
    size: "sm",
    // Fills the gap beside Dev Log on the widest screens.
    fitClassName: "2xl:col-span-2",
  },
  "dev-log": {
    title: "Dev Log",
    description: "The latest site updates.",
    icon: NotebookPen,
    size: "sm",
  },
  "this-week": {
    title: "This Week",
    description: "Everything starting in the next seven days, day by day.",
    icon: Zap,
    size: "md",
    // Full width on laptops, where Live Events (two columns) can't sit beside it.
    fitClassName: "lg:col-span-2 xl:col-span-1",
  },
  spotlight: {
    title: "Next Spotlight Hour",
    description: "The next Spotlight Hour's Pokémon, bonus and countdown.",
    icon: Heart,
    size: "sm",
  },
  hundo: {
    title: "Hundo CPs",
    description: "The CP a perfect (100% IV) catch has for each current raid boss.",
    icon: Target,
    size: "sm",
  },
  eggs: {
    title: "Egg Pool",
    description: "What hatches from each egg distance, and which can be shiny.",
    icon: Egg,
    size: "sm",
  },
  rocket: {
    title: "Team GO Rocket",
    description: "Giovanni and the leaders' line-ups, and the shadow Pokémon you can catch.",
    icon: Rocket,
    size: "sm",
  },
  "promo-codes": {
    title: "Promo Codes",
    description: "Active promo codes, ready to copy and redeem.",
    icon: Ticket,
    size: "sm",
  },
};
