import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { SidebarProvider } from "./shadcn/sidebar";
import { AppSidebar } from "./Sidebar";
import { DashboardEditProvider, useDashboardEdit } from "./Dashboard/DashboardEditProvider";
import { setPathname } from "@/test/mocks/navigation";

function renderSidebar() {
  return render(
    <SidebarProvider>
      <AppSidebar />
    </SidebarProvider>,
  );
}

describe("AppSidebar", () => {
  it("links to each sidebar page", () => {
    renderSidebar();
    expect(screen.getByRole("link", { name: "Events" })).toHaveAttribute("href", "/events");
    expect(screen.getByRole("link", { name: "Raids" })).toHaveAttribute("href", "/raids");
    expect(screen.getByRole("link", { name: "Pokedex" })).toHaveAttribute("href", "/pokemon?gen=1");
    expect(screen.getByRole("link", { name: "Research" })).toHaveAttribute("href", "/research");
    expect(screen.getByRole("link", { name: "Eggs" })).toHaveAttribute("href", "/eggs");
    expect(screen.getByRole("link", { name: "Team GO Rocket" })).toHaveAttribute("href", "/rocket");
  });

  it("leaves out pages hidden from the sidebar", () => {
    renderSidebar();
    expect(screen.queryByRole("link", { name: "More" })).not.toBeInTheDocument();
  });

  it("opens the Events submenu by default", () => {
    renderSidebar();
    expect(screen.getByRole("link", { name: "Live Events" })).toHaveAttribute("href", "/events/live");
    expect(screen.queryByRole("link", { name: "Max Battles" })).not.toBeInTheDocument();
  });

  it("toggles a submenu with its own labelled button", async () => {
    const user = userEvent.setup();
    renderSidebar();

    await user.click(screen.getByRole("button", { name: "Toggle Raids menu" }));
    expect(screen.getByRole("link", { name: "Max Battles" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Toggle Raids menu" }));
    expect(screen.queryByRole("link", { name: "Max Battles" })).not.toBeInTheDocument();
  });

  it("still toggles the submenu when the page link is clicked", async () => {
    const user = userEvent.setup();
    renderSidebar();

    await user.click(screen.getByRole("link", { name: "Raids" }));

    expect(screen.getByRole("link", { name: "Max Battles" })).toBeInTheDocument();
  });

  it("doesn't nest links and buttons", () => {
    const { container } = renderSidebar();
    const sidebar = within(container);
    expect(sidebar.getAllByRole("link").length).toBeGreaterThan(0);
    expect(container.querySelector("a button, button a")).toBeNull();
  });

  describe("Customize dashboard button", () => {
    beforeEach(() => localStorage.clear());

    function EditingProbe() {
      return <p>{useDashboardEdit().editing ? "editing" : "not editing"}</p>;
    }

    function renderWithEditor() {
      return render(
        <DashboardEditProvider>
          <SidebarProvider>
            <AppSidebar />
          </SidebarProvider>
          <EditingProbe />
        </DashboardEditProvider>,
      );
    }

    it("sits in the sidebar footer on the dashboard and opens the editor", async () => {
      const user = userEvent.setup();
      const { container } = renderWithEditor();
      const button = screen.getByRole("button", { name: /customize dashboard/i });
      expect(button.closest("[data-sidebar=footer]")).not.toBeNull();

      await user.click(button);
      expect(screen.getByText("editing")).toBeInTheDocument();
      expect(container.querySelector("[data-sidebar=footer]")).toHaveTextContent("Done customizing");

      await user.click(screen.getByRole("button", { name: /done customizing/i }));
      expect(screen.getByText("not editing")).toBeInTheDocument();
    });

    it("shows a New badge until the editor has been opened", async () => {
      const user = userEvent.setup();
      renderWithEditor();
      expect(screen.getByRole("button", { name: "Customize dashboard (new)" })).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /customize dashboard/i }));
      await user.click(screen.getByRole("button", { name: /done customizing/i }));
      expect(screen.getByRole("button", { name: /customize dashboard/i })).not.toHaveTextContent("New");
    });

    it("only appears on the dashboard", () => {
      setPathname("/raids");
      renderWithEditor();
      expect(screen.queryByRole("button", { name: /customize dashboard/i })).not.toBeInTheDocument();
    });
  });
});
