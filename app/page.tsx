import { CurrentEventsCarousel } from "@/components/ClientComponents/EventCarousel";
import { DashboardGrid } from "@/components/Dashboard/DashboardGrid";
import { WIDGETS } from "@/components/Dashboard/widgetCatalog";
import { EggPool } from "@/components/Dashboard/widgets/EggPool";
import { HundoCPs } from "@/components/Dashboard/widgets/HundoCPs";
import { PromoCodes } from "@/components/Dashboard/widgets/PromoCodes";
import { RocketLeaders } from "@/components/Dashboard/widgets/RocketLeaders";
import { SpotlightHour } from "@/components/Dashboard/widgets/SpotlightHour";
import { ThisWeek } from "@/components/Dashboard/widgets/ThisWeek";
import { DashboardCard } from "@/components/CustomCards/DashboardCard";
import UpcomingEventsDashboard from "@/components/EventsGroup/UpcomingEventsDash";
import PageContainer from "@/components/PageContainer";
import { BoostedShinies } from "@/components/PokemonGroup/BoostedShinies";
import RaidsDash from "@/components/RaidsGroup/RaidsDash";
import { Button } from "@/components/shadcn/button";
import { LAYOUT_STORAGE_KEY, WidgetId } from "@/utils/dashboardLayout";
import { getEggs } from "@/utils/getEggs";
import { getEvents } from "@/utils/getEvents";
import { getRocketLineups } from "@/utils/getRocketLineups";
import { getLeakDuckEvents } from "@/utils/leakDuck";
import { CalendarDays } from "lucide-react";
import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "ProfessorWillow | Dashboard",
  description:
    "professorwillow.me - Dashboard for everything Pokemon GO, events, shiny pokemon, community, and more!",
  keywords: [
    "pokemon go",
    "pokemon go events",
    "current events",
    "event calendar",
    "professor willow",
    "shiny pokemon",
    "gbl builds",
    "iv calculator",
    "boosted shiny pokemon go",
  ],
  openGraph: {
    url: "https://professorwillow.me/",
    type: "website",
    title: "ProfessorWillow | Dashboard",
    description:
      "professorwillow.me - Dashboard for everything Pokemon GO, events, shiny pokemon, community, and more!",
    images: [
      {
        url: "https://professorwillow.me/branding/card.png", //ABSOLUTE PATH
        width: 1200,
        height: 630,
        alt: "professorwillow.me",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ProfessorWillow | Pokemon GO Companion",
    description:
      "professorwillow.me - Dashboard for everything Pokemon GO, events, shiny pokemon, community, and more!",
    images: [
      {
        url: "https://professorwillow.me/branding/card.png",
        width: 1200,
        height: 630,
        alt: "professorwillow.me",
      },
    ],
  },
};

export default async function DashboardPage() {
  const [events, leakDuck, eggs, rocket] = await Promise.all([
    getEvents(),
    getLeakDuckEvents(),
    getEggs(),
    getRocketLineups(),
  ]);

  // Every widget is rendered here, on the server; DashboardGrid shows the
  // viewer's chosen ones in their order. Grid spans come from WIDGETS sizes.
  const widgets: Record<WidgetId, React.ReactNode> = {
    "live-events": (
      <DashboardCard
        title={WIDGETS["live-events"].title}
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href="/events/live">View All</Link>
          </Button>
        }
      >
        <CurrentEventsCarousel events={events} />
      </DashboardCard>
    ),

    upcoming: (
      <DashboardCard
        title={WIDGETS.upcoming.title}
        button={{
          text: "View all upcoming",
          href: "/events/upcoming",
          icon: CalendarDays,
        }}
      >
        <UpcomingEventsDashboard events={events} />
      </DashboardCard>
    ),

    welcome: (
      <DashboardCard
        title={WIDGETS.welcome.title}
        description="ProfessorWillow will become your best Pokemon GO companion, helping you plan for upcoming events, and finding out the information you want at a glance!"
      >
        <div className="flex items-center justify-center h-full bg-linear-to-br from-primary/65 to-accent/65 rounded-lg">
          <Image
            src="/ProfessorWillowHS.png"
            alt="ProfessorWillow"
            width={100}
            height={100}
            className="p-2"
          />
        </div>
      </DashboardCard>
    ),

    "boosted-shinies": (
      <DashboardCard title={WIDGETS["boosted-shinies"].title}>
        <BoostedShinies events={events} leakDuck={leakDuck} />
      </DashboardCard>
    ),

    raids: (
      <DashboardCard
        title={WIDGETS.raids.title}
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href="/raids" aria-label="More Raid Details">
              More Details
            </Link>
          </Button>
        }
      >
        <RaidsDash />
      </DashboardCard>
    ),

    discord: (
      <DashboardCard
        title={WIDGETS.discord.title}
        button={{
          text: "Join professorwillow.me",
          href: "https://discord.gg/dvHNCQ8byh",
          className: "w-full",
          target: "_blank",
        }}
      >
        <div className="flex flex-col items-center justify-center h-full gap-2">
          <span className="text-4xl">💬</span>
          <p className="text-sm text-muted-foreground text-center">
            Join the ProfessorWillow community server and meet likeminded
            researchers!
          </p>
        </div>
      </DashboardCard>
    ),

    "dev-log": (
      <DashboardCard
        title={WIDGETS["dev-log"].title}
        description="Thank you so much for using ProfessorWillow!! Currently viewing last 3 site updates."
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href="https://github.com/JoshHofer01/professor-willow/commits/main/">
              Full Log
            </Link>
          </Button>
        }
      >
        <div className="flex flex-col text-xs gap-1">
          <div className="inline-flex gap-2">
            <p>
              Source for assets has been changed while original source is updating.
            </p>
          </div>
          <div className="inline-flex gap-2">
            <p>
              - Added{" "}
              <Link
                href="/research"
                className="text-blue-300 hover:underline hover:underline-offset-2"
              >/research</Link>{" "}
              to view all research tasks with encounter rewards{" "}
            </p>
          </div>
          <div className="inline-flex gap-2">
            <p>- Improved Raid Boss widget</p>
          </div>
        </div>
      </DashboardCard>
    ),

    "this-week": (
      <DashboardCard
        title={WIDGETS["this-week"].title}
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href="/events/upcoming">All Upcoming</Link>
          </Button>
        }
      >
        <ThisWeek events={events} />
      </DashboardCard>
    ),

    spotlight: (
      <DashboardCard title={WIDGETS.spotlight.title}>
        <SpotlightHour events={events} />
      </DashboardCard>
    ),

    hundo: (
      <DashboardCard
        title={WIDGETS.hundo.title}
        description="Catch CP of a perfect raid boss."
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href="/raids">Raids</Link>
          </Button>
        }
      >
        <HundoCPs />
      </DashboardCard>
    ),

    eggs: (
      <DashboardCard
        title={WIDGETS.eggs.title}
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href="/eggs">View All</Link>
          </Button>
        }
      >
        <EggPool groups={eggs} />
      </DashboardCard>
    ),

    rocket: (
      <DashboardCard
        title={WIDGETS.rocket.title}
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href="/rocket">All Line-ups</Link>
          </Button>
        }
      >
        <RocketLeaders leaders={rocket?.leaders ?? null} />
      </DashboardCard>
    ),

    // Placeholders for future widgets, kept from the original layout:
    // {/* Boosted Spawns */}
    // {/* <DashboardCard
    // title="Boosted Spawns"
    // action={<div className="flex flex-col text-sm text-right"><p>Last edit:</p><p className="font-semibold">22nd Dec</p></div>}
    // >
    // <div className="flex items-center justify-center h-32 xl:h-full bg-linear-to-br from-foreground/20 to-background/20 rounded-lg">
    // <span className="text-xl font-semibold">Coming soon</span>
    // </div>
    // </DashboardCard> */}
    // {/* GBL Builds */}
    // {/* <DashboardCard
    // title="GBL Builds"
    // description="Recommended builds for GO Battle League"
    // action={
    // <Button variant="ghost" size="sm">
    // Coming soon
    // </Button>
    // }
    // >
    // <div className="flex flex-col gap-2 h-full">
    // <div className="flex-1 bg-muted rounded-lg flex items-center justify-center">
    // <span className="text-4xl py-2">⚔️</span>
    // </div>
    // </div>
    // </DashboardCard> */}

    "promo-codes": (
      <DashboardCard title={WIDGETS["promo-codes"].title}>
        <PromoCodes events={events} />
      </DashboardCard>
    ),
  };

  return (
    <PageContainer>
      {/* suppressHydrationWarning: the script below may add data-pending first. */}
      <div data-dashboard suppressHydrationWarning>
        {/* Before paint, so a saved layout shows skeletons instead of the default order. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem(${JSON.stringify(LAYOUT_STORAGE_KEY)}))document.currentScript.parentElement.setAttribute("data-pending","")}catch(e){}`,
          }}
        />
        <DashboardGrid widgets={widgets} />
      </div>
    </PageContainer>
  );
}
