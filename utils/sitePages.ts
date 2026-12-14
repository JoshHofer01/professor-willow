import { Calendar, ClockCheck, Egg, Inbox, LucideIcon, Rocket, Swords } from "lucide-react";

export interface PageProps {
  title: string;
  href: string;
  icon: LucideIcon;
  hasMenu: boolean;
  components?: {
    title: string;
    href: string;
    description: string;
    /** Classes that hide the item at some widths, e.g. where it's already in the top nav. */
    hidesAt?: string;
  }[];
  hidesAt: string;
  showsOnSidebar: boolean;
  showsAtMin: boolean;
}

export const pages: PageProps[] = [
  {
    title: "Events",
    href: "/events",
    icon: Calendar,
    hasMenu: true,
    components: [
      {
        title: "Overview",
        href: "/events",
        description:
          "Overview of live, upcoming, and completed events currently in LeekDuck database",
      },
      {
        title: "Live Events",
        href: "/events/live",
        description: "",
      },
      {
        title: "Upcoming Events",
        href: "/events/upcoming",
        description: "",
      },
      {
        title: "Completed Events",
        href: "/events/completed",
        description: "",
      },
    ],
    hidesAt: "",
    showsOnSidebar: true,
    showsAtMin: true,
  },
  {
    title: "Raids",
    href: "/raids",
    icon: Swords,
    hasMenu: true,
    components: [
      {
        title: "Raid Bosses",
        href: "/raids",
        description:
          "Check important information about the current Raid Boss rotation",
      },
      {
        title: "Max Battles",
        href: "/battles",
        description: "View all Max Battle Pokemon currently in rotation",
      },
    ],
    hidesAt: "",
    showsOnSidebar: true,
    showsAtMin: true,
  },
  {
    title: "Pokedex",
    href: "/pokemon?gen=1",
    icon: Inbox,
    hasMenu: false,
    hidesAt: "hidden sm:block",
    showsOnSidebar: true,
    showsAtMin: false,
  },
  {
    title: "Research",
    href: "/research",
    icon: ClockCheck,
    hasMenu: false,
    hidesAt: "hidden sm:block",
    showsOnSidebar: true,
    showsAtMin: false
  },
  // Sidebar only: in the top nav these live in "More", which has room for them.
  {
    title: "Eggs",
    href: "/eggs",
    icon: Egg,
    hasMenu: false,
    hidesAt: "hidden",
    showsOnSidebar: true,
    showsAtMin: false,
  },
  {
    title: "Team GO Rocket",
    href: "/rocket",
    icon: Rocket,
    hasMenu: false,
    hidesAt: "hidden",
    showsOnSidebar: true,
    showsAtMin: false,
  },
  {
    title: "More",
    href: "/",
    icon: Calendar,
    hasMenu: true,
    components: [
      // Pokedex and Research are top-level from sm up.
      {
        title: "Pokedex",
        href: "/pokemon?gen=1",
        description:
          "View a list of all 1,025 Pokemon that includes variants, species differences, and special forms",
        hidesAt: "sm:hidden",
      },
      {
        title: "Research Rewards",
        href: "/research",
        description:
          "See all current research tasks with Pokemon as the reward",
        hidesAt: "sm:hidden",
      },
      {
        title: "Egg Pool",
        href: "/eggs",
        description: "See what hatches from each egg distance, and which can be shiny",
      },
      {
        title: "Team GO Rocket",
        href: "/rocket",
        description: "Giovanni, leader and grunt line-ups, and the shadow Pokemon you can catch",
      },
    ],
    hidesAt: "",
    showsOnSidebar: false,
    showsAtMin: true
  }
];
