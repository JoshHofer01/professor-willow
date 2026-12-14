import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HINT_STORAGE_KEY } from "@/hooks/use-dashboard-hint";
import {
  DEFAULT_LAYOUT,
  DEFAULT_ORDER,
  LAYOUT_STORAGE_KEY,
  WIDGET_IDS,
  WidgetId,
  serializeLayout,
} from "@/utils/dashboardLayout";
import { DashboardGrid, layoutAfterDrag } from "./DashboardGrid";
import { WIDGETS } from "./widgetCatalog";

// Each widget is a stand-in with a link, so inert-ness can be checked.
const widgets = Object.fromEntries(
  WIDGET_IDS.map((id) => [
    id,
    <div key={id}>
      <p>{`${id} content`}</p>
      <a href={`/${id}`}>{`${id} link`}</a>
    </div>,
  ]),
) as Record<WidgetId, React.ReactNode>;

const renderedOrder = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>("[data-widget]")).map((el) => el.dataset.widget);

const saveLayout = (order: WidgetId[]) =>
  localStorage.setItem(LAYOUT_STORAGE_KEY, serializeLayout({ ...DEFAULT_LAYOUT, order }));

const savedOrder = () => JSON.parse(localStorage.getItem(LAYOUT_STORAGE_KEY) ?? "null")?.order;

beforeEach(() => localStorage.clear());

describe("layoutAfterDrag", () => {
  const drag = (active: WidgetId, over: WidgetId | null) =>
    layoutAfterDrag(DEFAULT_LAYOUT, {
      active: { id: active } as never,
      over: over ? ({ id: over } as never) : null,
    });

  it("moves the dragged widget to where it was dropped", () => {
    expect(drag("discord", "welcome").order.slice(0, 4)).toEqual([
      "live-events",
      "upcoming",
      "discord",
      "welcome",
    ]);
  });

  it("keeps the layout when dropped on itself or outside the grid", () => {
    expect(drag("discord", "discord")).toBe(DEFAULT_LAYOUT);
    expect(drag("discord", null)).toBe(DEFAULT_LAYOUT);
  });
});

describe("DashboardGrid", () => {
  it("shows the default widgets in the default order", () => {
    const { container } = render(<DashboardGrid widgets={widgets} />);
    expect(renderedOrder(container)).toEqual([...DEFAULT_ORDER]);
    expect(screen.queryByText("eggs content")).not.toBeInTheDocument();
  });

  it("gives each widget its named size's grid classes", () => {
    const { container } = render(<DashboardGrid widgets={widgets} />);
    const cell = (id: WidgetId) => container.querySelector(`[data-widget="${id}"]`)!;
    expect(cell("live-events")).toHaveClass("md:col-span-2", "md:row-span-2", "xl:row-span-1", "2xl:row-span-2");
    expect(cell("raids")).toHaveClass("row-span-3");
    expect(cell("upcoming")).toHaveClass("md:col-span-2", "lg:col-span-1");
    expect(cell("discord")).toHaveClass("2xl:col-span-2");
  });

  it("shows a saved layout's widgets in its order", () => {
    saveLayout(["eggs", "raids", "welcome"]);
    const { container } = render(<DashboardGrid widgets={widgets} />);
    expect(renderedOrder(container)).toEqual(["eggs", "raids", "welcome"]);
    expect(screen.queryByText("live-events content")).not.toBeInTheDocument();
  });

  it("skips widgets the page didn't render", () => {
    const { container } = render(<DashboardGrid widgets={{ welcome: widgets.welcome, raids: widgets.raids }} />);
    expect(renderedOrder(container)).toEqual(["welcome", "raids"]);
  });

  it("isn't draggable outside edit mode, so cards aren't extra tab stops", () => {
    render(<DashboardGrid widgets={widgets} />);
    expect(screen.queryByRole("button", { name: /^Move / })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Remove / })).not.toBeInTheDocument();
    expect(document.querySelector("[inert]")).toBeNull();
    expect(screen.getByRole("link", { name: "welcome link" })).toBeVisible();
  });

  describe("edit mode", () => {
    async function enterEditMode() {
      const user = userEvent.setup();
      const view = render(<DashboardGrid widgets={widgets} />);
      await user.click(screen.getByRole("button", { name: "Customize" }));
      return { user, ...view };
    }

    it("shows remove buttons and drag handles, and makes contents inert", async () => {
      await enterEditMode();
      expect(screen.getAllByRole("button", { name: /^Remove / })).toHaveLength(DEFAULT_ORDER.length);
      expect(screen.getByRole("button", { name: "Move Discord" })).toBeInTheDocument();
      expect(screen.getByText("welcome link").closest("[inert]")).not.toBeNull();
      // The toolbar's, and a floating one for phones.
      expect(screen.getAllByRole("button", { name: "Done" })).toHaveLength(2);
    });

    it("keeps the remove button outside the drag handle", async () => {
      await enterEditMode();
      const remove = screen.getByRole("button", { name: "Remove Discord" });
      const handle = screen.getByRole("button", { name: "Move Discord" });
      expect(handle.contains(remove)).toBe(false);
      expect(remove.closest("[inert]")).toBeNull();
    });

    it("removes a widget and remembers it", async () => {
      const { user, container } = await enterEditMode();
      await user.click(screen.getByRole("button", { name: "Remove Welcome to ProfessorWillow" }));
      expect(renderedOrder(container)).not.toContain("welcome");
      expect(savedOrder()).not.toContain("welcome");
    });

    it("moves focus to the next card's remove button after removing one", async () => {
      const { user } = await enterEditMode();
      await user.click(screen.getByRole("button", { name: "Remove Welcome to ProfessorWillow" }));
      // Welcome was followed by Boosted Shinies.
      expect(screen.getByRole("button", { name: "Remove Boosted Shinies" })).toHaveFocus();
    });

    it("moves focus to the add tile after removing the last card", async () => {
      saveLayout(["raids"]);
      const user = userEvent.setup();
      render(<DashboardGrid widgets={widgets} />);
      await user.click(screen.getByRole("button", { name: "Customize" }));
      await user.click(screen.getByRole("button", { name: "Remove Current Raid Bosses" }));
      const buttons = screen.getAllByRole("button", { name: "Add widget" });
      expect(buttons[buttons.length - 1]).toHaveFocus();
    });

    it("adds a hidden widget from the dialog, at the end", async () => {
      const { user, container } = await enterEditMode();
      await user.click(screen.getAllByRole("button", { name: "Add widget" })[0]);
      const dialog = await screen.findByRole("dialog", { name: "Add a widget" });
      for (const id of ["hundo", "eggs", "rocket", "promo-codes"] as const) {
        expect(within(dialog).getByText(WIDGETS[id].title)).toBeInTheDocument();
      }

      await user.click(within(dialog).getByRole("button", { name: "Add Egg Pool" }));

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(renderedOrder(container).at(-1)).toBe("eggs");
      expect(savedOrder()?.at(-1)).toBe("eggs");
    });

    it("opens the dialog from the add tile too", async () => {
      const { user } = await enterEditMode();
      const buttons = screen.getAllByRole("button", { name: "Add widget" });
      await user.click(buttons[buttons.length - 1]);
      expect(await screen.findByRole("dialog", { name: "Add a widget" })).toBeInTheDocument();
    });

    it("hides the add tile once everything is on the dashboard", async () => {
      saveLayout([...WIDGET_IDS]);
      const user = userEvent.setup();
      render(<DashboardGrid widgets={widgets} />);
      await user.click(screen.getByRole("button", { name: "Customize" }));
      // Only the toolbar button remains.
      expect(screen.getAllByRole("button", { name: "Add widget" })).toHaveLength(1);
    });

    it("resets to the default layout", async () => {
      saveLayout(["eggs"]);
      const user = userEvent.setup();
      const { container } = render(<DashboardGrid widgets={widgets} />);
      await user.click(screen.getByRole("button", { name: "Customize" }));
      await user.click(screen.getByRole("button", { name: "Reset to the default layout" }));
      expect(renderedOrder(container)).toEqual([...DEFAULT_ORDER]);
      expect(localStorage.getItem(LAYOUT_STORAGE_KEY)).toBeNull();
    });

    it("leaves edit mode with Done", async () => {
      const { user } = await enterEditMode();
      // Two Done buttons: the toolbar's and the floating one for phones.
      await user.click(screen.getAllByRole("button", { name: "Done" })[0]);
      expect(screen.queryByRole("button", { name: /^Remove / })).not.toBeInTheDocument();
      expect(document.querySelector("[inert]")).toBeNull();
    });

    it("leaves edit mode with Escape", async () => {
      const { user } = await enterEditMode();
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("button", { name: /^Remove / })).not.toBeInTheDocument();
    });

    it("only closes the dialog on Escape, staying in edit mode", async () => {
      const { user } = await enterEditMode();
      await user.click(screen.getAllByRole("button", { name: "Add widget" })[0]);
      await screen.findByRole("dialog");
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: /^Remove / }).length).toBeGreaterThan(0);
    });

    it("ignores an Escape something else already handled", async () => {
      await enterEditMode();
      const event = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
      event.preventDefault();
      act(() => {
        window.dispatchEvent(event);
      });
      expect(screen.getAllByRole("button", { name: /^Remove / }).length).toBeGreaterThan(0);
    });
  });

  describe("long-press", () => {
    it("enters edit mode when a card is held on a touch screen", () => {
      vi.useFakeTimers();
      render(<DashboardGrid widgets={widgets} />);
      const card = screen.getByText("welcome content");
      fireEvent.pointerDown(card, { pointerType: "touch", clientX: 10, clientY: 10 });
      act(() => vi.advanceTimersByTime(500));
      expect(screen.getAllByRole("button", { name: /^Remove / }).length).toBe(DEFAULT_ORDER.length);
    });
  });

  describe("hint", () => {
    it("invites first-time visitors to customize", () => {
      render(<DashboardGrid widgets={widgets} />);
      expect(screen.getByText(/add Egg Pool, Team GO Rocket/)).toBeInTheDocument();
      expect(screen.getByText(/press and hold a card/)).toBeInTheDocument();
    });

    it("goes away for good once edit mode has been opened", async () => {
      const user = userEvent.setup();
      const { unmount } = render(<DashboardGrid widgets={widgets} />);
      await user.click(screen.getByRole("button", { name: "Customize" }));
      await user.click(screen.getAllByRole("button", { name: "Done" })[0]);
      expect(screen.queryByText(/add Egg Pool/)).not.toBeInTheDocument();
      expect(localStorage.getItem(HINT_STORAGE_KEY)).toBe("1");

      unmount();
      render(<DashboardGrid widgets={widgets} />);
      expect(screen.queryByText(/add Egg Pool/)).not.toBeInTheDocument();
    });
  });

  describe("loading a saved layout", () => {
    function Page() {
      return (
        <div data-dashboard suppressHydrationWarning>
          <DashboardGrid widgets={widgets} />
        </div>
      );
    }

    /** Server-renders the page, marks it pending like the inline script, then hydrates it. */
    function hydratePage() {
      const container = document.createElement("div");
      container.innerHTML = renderToString(<Page />);
      document.body.appendChild(container);
      const dashboard = container.querySelector<HTMLElement>("[data-dashboard]")!;
      if (localStorage.getItem(LAYOUT_STORAGE_KEY)) dashboard.setAttribute("data-pending", "");

      // Record, synchronously, what was on screen when the skeleton was dropped.
      const orderWhenRevealed: (string | undefined)[][] = [];
      const removeAttribute = Element.prototype.removeAttribute;
      const spy = vi.spyOn(Element.prototype, "removeAttribute").mockImplementation(function (
        this: Element,
        name: string,
      ) {
        if (this === dashboard && name === "data-pending") orderWhenRevealed.push(renderedOrder(container));
        return removeAttribute.call(this, name);
      });

      render(<Page />, { container, hydrate: true });
      return { container, dashboard, orderWhenRevealed, spy };
    }

    it("server-renders the default order, even with a saved layout", () => {
      saveLayout(["eggs", "raids"]);
      const html = document.createElement("div");
      html.innerHTML = renderToString(<Page />);
      expect(renderedOrder(html)).toEqual([...DEFAULT_ORDER]);
    });

    it("keeps the skeleton until the saved layout is on screen", async () => {
      saveLayout(["eggs", "raids", "welcome"]);
      const { container, dashboard, orderWhenRevealed } = hydratePage();
      await act(async () => {});

      expect(dashboard.hasAttribute("data-pending")).toBe(false);
      expect(renderedOrder(container)).toEqual(["eggs", "raids", "welcome"]);
      // Never revealed while the default order was showing.
      expect(orderWhenRevealed).toEqual([["eggs", "raids", "welcome"]]);
    });

    it("has no skeleton for visitors with the default layout", async () => {
      const { dashboard } = hydratePage();
      await act(async () => {});
      expect(dashboard.hasAttribute("data-pending")).toBe(false);
    });
  });
});
