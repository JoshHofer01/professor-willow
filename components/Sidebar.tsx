"use client"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/shadcn/sidebar";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { pages, PageProps } from "@/utils/sitePages";
import { Check, ChevronDownIcon, LayoutGrid, Minus } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./shadcn/collapsible";
import { Button } from "./shadcn/button";
import { useDashboardEdit } from "./Dashboard/DashboardEditProvider";
import { useDashboardHint } from "@/hooks/use-dashboard-hint";

function SidebarPage({
  page,
  open,
  onOpenChange,
}: {
  page: PageProps;
  /** Whether this page's submenu is the one open. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Collapsible open={open} onOpenChange={onOpenChange} className="group/collapsible">
      <SidebarMenuItem className="my-1">
        {/* A link, not a button: opening the page also toggles its submenu. */}
        <SidebarMenuButton asChild className="font-semibold">
          <Link
            href={page.href}
            onClick={page.hasMenu ? () => onOpenChange(!open) : undefined}
          >
            <page.icon />
            <span>{page.title}</span>
          </Link>
        </SidebarMenuButton>
        {page.hasMenu && (
          <>
            <CollapsibleTrigger asChild>
              <SidebarMenuAction aria-label={`Toggle ${page.title} menu`}>
                <ChevronDownIcon className="group-data-[state=open]/collapsible:hidden" />
                <Minus className="group-data-[state=closed]/collapsible:hidden" />
              </SidebarMenuAction>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                {page.components?.map((subPage) => (
                  <SidebarMenuSubItem key={subPage.title}>
                    <SidebarMenuSubButton asChild>
                      <Link href={subPage.href}>{subPage.title}</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                ))}
              </SidebarMenuSub>
            </CollapsibleContent>
          </>
        )}
      </SidebarMenuItem>
    </Collapsible>
  );
}

/** The dashboard's Customize button, at the bottom of the sidebar on the dashboard only. */
function CustomizeDashboardButton() {
  const pathname = usePathname();
  const { editing, openEditor, closeEditor } = useDashboardEdit();
  const { showHint } = useDashboardHint();

  if (pathname !== "/") return null;

  return editing ? (
    <Button data-customize-button className="w-full" onClick={closeEditor}>
      <Check aria-hidden="true" />
      Done customizing
    </Button>
  ) : (
    <Button
      data-customize-button
      // The badge is decorative, so name the button in full while it shows.
      aria-label={showHint ? "Customize dashboard (new)" : undefined}
      className="relative w-full"
      onClick={openEditor}
    >
      <LayoutGrid aria-hidden="true" />
      Customize dashboard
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
  );
}

export function AppSidebar() {
  // One submenu open at a time: two open at once overflow short screens.
  const [openMenu, setOpenMenu] = useState<string | null>("Events");

  return (
    <Sidebar>
      <SidebarContent>
        <SidebarGroup>
          <Link href="/">
            <SidebarGroupLabel className="text-3xl mt-2 text-foreground">
              Professor
            </SidebarGroupLabel>
            <SidebarGroupLabel className="text-4xl text-foreground">Willow</SidebarGroupLabel>
          </Link>
          <div className="w-27 h-1 bg-accent mx-auto mt-2"></div>
          <SidebarGroupContent>
            <SidebarMenu className="mt-5">
              <SidebarGroup>
                <SidebarMenu>
                  {pages
                    .filter((page) => page.showsOnSidebar)
                    .map((page) => (
                      <SidebarPage
                        key={page.title}
                        page={page}
                        open={openMenu === page.title}
                        onOpenChange={(open) =>
                          setOpenMenu((current) => (open ? page.title : current === page.title ? null : current))
                        }
                      />
                    ))}
                </SidebarMenu>
              </SidebarGroup>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4">
        <CustomizeDashboardButton />
      </SidebarFooter>
    </Sidebar>
  );
}
