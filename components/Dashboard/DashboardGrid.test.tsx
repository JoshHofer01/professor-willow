import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HINT_STORAGE_KEY } from "@/hooks/use-dashboard-hint";
import {
  DEFAULT_LAYOUT,
  DEFAULT_ORDER,
  LAYOUT_STORAGE_KEY,
  WIDGET_IDS,
  WidgetId,
  serializeLayout,
} from "@/utils/dashboardLayout";
import { DashboardEditProvider } from "./DashboardEditProvider";
import { DashboardGrid, PENDING_ATTRIBUTE } from "./DashboardGrid";
import { layoutAfterDrag } from "./dashboardDrag";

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

function Dashboard(props: { widgets?: Partial<Record<WidgetId, React.ReactNode>> }) {
  return (
    <DashboardEditProvider>
      <DashboardGrid widgets={props.widgets ?? widgets} />
    </DashboardEditProvider>
  );
}

const renderedOrder = (container: ParentNode) =>
  Array.from(container.querySelectorAll<HTMLElement>("[data-widget]")).map((el) => el.dataset.widget);

const saveLayout = (order: WidgetId[]) =>
  localStorage.setItem(LAYOUT_STORAGE_KEY, serializeLayout({ ...DEFAULT_LAYOUT, order }));

const savedOrder = () => JSON.parse(localStorage.getItem(LAYOUT_STORAGE_KEY) ?? "null")?.order;

const editor = () => screen.getByRole("dialog", { name: "Customize dashboard" });
const box = (title: string) => within(editor()).getByRole("checkbox", { name: `Show ${title} on the dashboard` });

beforeEach(() => localStorage.clear());

describe("layoutAfterDrag", () => {
  const drag = (active: WidgetId, over: WidgetId | null) =>
    layoutAfterDrag(DEFAULT_LAYOUT, {
      active: { id: active } as never,
      over: over ? ({ id: over } as never) : null,
    });

  it("moves the dragged widget to where it was dropped", () => {
    expect(drag("rocket", "live-events").order.slice(0, 3)).toEqual(["this-week", "rocket", "live-events"]);
  });

  it("keeps the layout when dropped on itself or outside", () => {
    expect(drag("rocket", "rocket")).toBe(DEFAULT_LAYOUT);
    expect(drag("rocket", null)).toBe(DEFAULT_LAYOUT);
  });
});

describe("DashboardGrid", () => {
  it("shows the default widgets in the default order, with no toolbar above them", () => {
    const { container } = render(<Dashboard />);
    expect(renderedOrder(container)).toEqual([...DEFAULT_ORDER]);
    expect(screen.queryByText("raids content")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /add widget/i })).not.toBeInTheDocument();
  });

  it("gives each widget its named size's grid classes", () => {
    saveLayout(["live-events", "raids", "upcoming", "discord"]);
    const { container } = render(<Dashboard />);
    const cell = (id: WidgetId) => container.querySelector(`[data-widget="${id}"]`)!;
    expect(cell("live-events")).toHaveClass("md:col-span-2", "md:row-span-2", "xl:row-span-1");
    expect(cell("raids")).toHaveClass("row-span-3");
    expect(cell("upcoming")).toHaveClass("md:col-span-2", "lg:col-span-1");
    expect(cell("discord")).toHaveClass("2xl:col-span-2");
  });

  it("lets a widget's fit classes override its size's", () => {
    saveLayout(["this-week", "live-events"]);
    const { container } = render(<Dashboard />);
    const cell = (id: WidgetId) => container.querySelector(`[data-widget="${id}"]`)!;
    expect(cell("this-week")).toHaveClass("md:col-span-2", "lg:col-span-2", "xl:col-span-1");
    expect(cell("this-week")).not.toHaveClass("lg:col-span-1");
    expect(cell("live-events")).toHaveClass("2xl:row-span-1");
    expect(cell("live-events")).not.toHaveClass("2xl:row-span-2");
  });

  it("shows a saved layout's widgets in its order", () => {
    saveLayout(["eggs", "raids", "welcome"]);
    const { container } = render(<Dashboard />);
    expect(renderedOrder(container)).toEqual(["eggs", "raids", "welcome"]);
  });

  it("skips widgets the page didn't render", () => {
    const { container } = render(<Dashboard widgets={{ rocket: widgets.rocket, eggs: widgets.eggs }} />);
    expect(renderedOrder(container)).toEqual(["eggs", "rocket"]);
  });

  it("isn't editable outside edit mode", () => {
    render(<Dashboard />);
    expect(screen.queryByRole("button", { name: /^Move / })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Remove / })).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.querySelector("[inert]")).toBeNull();
  });

  describe("floating Customize button (phones)", () => {
    it("is only for small screens and opens the editor", async () => {
      const user = userEvent.setup();
      render(<Dashboard />);
      const button = screen.getByRole("button", { name: /customize/i });
      expect(button).toHaveClass("md:hidden", "fixed");
      await user.click(button);
      expect(editor()).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /^customize/i })).not.toBeInTheDocument();
    });

    it("announces the New badge as part of its name, not as a separate word", () => {
      render(<Dashboard />);
      expect(screen.getByRole("button", { name: "Customize (new)" })).toBeInTheDocument();
    });

    it("leaves room at the bottom so it never covers the last card", () => {
      const { container } = render(<Dashboard />);
      expect(container.querySelector(".grid")).toHaveClass("pb-16", "md:pb-0");
    });

    it("shows a New badge until the editor has been opened once", async () => {
      const user = userEvent.setup();
      const { unmount } = render(<Dashboard />);
      expect(screen.getByRole("button", { name: /customize/i })).toHaveTextContent("New");
      await user.click(screen.getByRole("button", { name: /customize/i }));
      await user.click(within(editor()).getByRole("button", { name: "Done" }));
      expect(screen.getByRole("button", { name: /customize/i })).not.toHaveTextContent("New");
      expect(localStorage.getItem(HINT_STORAGE_KEY)).toBe("1");

      unmount();
      render(<Dashboard />);
      expect(screen.getByRole("button", { name: /customize/i })).not.toHaveTextContent("New");
    });
  });

  describe("edit mode", () => {
    async function enterEditMode(order?: WidgetId[]) {
      if (order) saveLayout(order);
      const user = userEvent.setup();
      const view = render(<Dashboard />);
      await user.click(screen.getByRole("button", { name: /customize/i }));
      return { user, ...view };
    }

    it("wiggles the grid: remove buttons, drag handles and inert contents", async () => {
      await enterEditMode();
      expect(screen.getAllByRole("button", { name: /^Remove / })).toHaveLength(DEFAULT_ORDER.length);
      expect(screen.getByRole("button", { name: "Move Team GO Rocket" })).toBeInTheDocument();
      expect(screen.getByText("eggs link").closest("[inert]")).not.toBeNull();
    });

    it("keeps the remove button outside the drag handle", async () => {
      await enterEditMode();
      const remove = screen.getByRole("button", { name: "Remove Team GO Rocket" });
      expect(screen.getByRole("button", { name: "Move Team GO Rocket" }).contains(remove)).toBe(false);
      expect(remove.closest("[inert]")).toBeNull();
    });

    it("lists every widget: ticked ones with position and size, then the rest", async () => {
      await enterEditMode(["raids", "live-events"]);
      const panel = editor();
      expect(within(panel).getByText("On your dashboard (2)")).toBeInTheDocument();

      const raids = box("Current Raid Bosses").closest("li")!;
      expect(box("Current Raid Bosses")).toHaveAttribute("aria-checked", "true");
      expect(raids).toHaveTextContent("Position 1 · Large");
      expect(box("Live Events").closest("li")).toHaveTextContent("Position 2 · Extra large");

      expect(box("Egg Pool")).toHaveAttribute("aria-checked", "false");
      expect(within(panel).getAllByRole("checkbox")).toHaveLength(WIDGET_IDS.length);
      expect(within(panel).getByText("Not on your dashboard")).toBeInTheDocument();
    });

    it("adds a widget at the end when ticked, keeping the panel open and the focus on it", async () => {
      const { user, container } = await enterEditMode(["raids"]);
      await user.click(box("Egg Pool"));

      expect(editor()).toBeInTheDocument();
      expect(renderedOrder(container)).toEqual(["raids", "eggs"]);
      expect(savedOrder()).toEqual(["raids", "eggs"]);
      expect(box("Egg Pool")).toHaveAttribute("aria-checked", "true");
      expect(box("Egg Pool").closest("li")).toHaveTextContent("Position 2 · Small");
      expect(box("Egg Pool")).toHaveFocus();
    });

    it("removes a widget when unticked, moving it to the other list", async () => {
      const { user, container } = await enterEditMode(["raids", "eggs"]);
      await user.click(box("Current Raid Bosses"));

      expect(editor()).toBeInTheDocument();
      expect(renderedOrder(container)).toEqual(["eggs"]);
      expect(box("Current Raid Bosses")).toHaveAttribute("aria-checked", "false");
      expect(box("Current Raid Bosses")).toHaveFocus();
      expect(within(editor()).getByText("On your dashboard (1)")).toBeInTheDocument();
    });

    it("offers a drag handle for each widget on the dashboard only", async () => {
      await enterEditMode(["raids", "eggs"]);
      const panel = editor();
      expect(within(panel).getByRole("button", { name: "Reorder Current Raid Bosses" })).toBeInTheDocument();
      expect(within(panel).getByRole("button", { name: "Reorder Egg Pool" })).toBeInTheDocument();
      expect(within(panel).queryByRole("button", { name: "Reorder Hundo CPs" })).not.toBeInTheDocument();
    });

    it("removes a card from its badge without closing the panel, and moves focus on", async () => {
      const { user, container } = await enterEditMode();
      await user.click(screen.getByRole("button", { name: "Remove Egg Pool" }));

      expect(editor()).toBeInTheDocument();
      expect(renderedOrder(container)).not.toContain("eggs");
      expect(savedOrder()).not.toContain("eggs");
      // Egg Pool was followed by Team GO Rocket.
      expect(screen.getByRole("button", { name: "Remove Team GO Rocket" })).toHaveFocus();
    });

    it("resets to the default layout", async () => {
      const { user, container } = await enterEditMode(["eggs"]);
      await user.click(within(editor()).getByRole("button", { name: /reset to default/i }));
      expect(renderedOrder(container)).toEqual([...DEFAULT_ORDER]);
      expect(localStorage.getItem(LAYOUT_STORAGE_KEY)).toBeNull();
    });

    it("leaves edit mode with Done", async () => {
      const { user } = await enterEditMode();
      await user.click(within(editor()).getByRole("button", { name: "Done" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /^Remove / })).not.toBeInTheDocument();
      expect(document.querySelector("[inert]")).toBeNull();
    });

    it("returns focus to the Customize button when the editor closes", async () => {
      const { user } = await enterEditMode();
      await user.click(within(editor()).getByRole("button", { name: "Done" }));
      expect(screen.getByRole("button", { name: /customize/i })).toHaveFocus();

      await user.click(screen.getByRole("button", { name: /customize/i }));
      await user.keyboard("{Escape}");
      expect(screen.getByRole("button", { name: /customize/i })).toHaveFocus();
    });

    it("leaves edit mode with the panel's close button", async () => {
      const { user } = await enterEditMode();
      await user.click(within(editor()).getByRole("button", { name: "Close" }));
      expect(screen.queryByRole("button", { name: /^Remove / })).not.toBeInTheDocument();
    });

    it("leaves edit mode with Escape", async () => {
      const { user } = await enterEditMode();
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /^Remove / })).not.toBeInTheDocument();
    });

    it("only cancels a keyboard drag on Escape, staying in edit mode", async () => {
      const { user } = await enterEditMode(["raids", "eggs"]);
      within(editor()).getByRole("button", { name: "Reorder Egg Pool" }).focus();
      await user.keyboard(" "); // pick up
      await user.keyboard("{Escape}"); // cancel the drag

      expect(editor()).toBeInTheDocument();
      expect(savedOrder()).toEqual(["raids", "eggs"]);

      await user.keyboard("{Escape}"); // now leaves edit mode
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  describe("long-press", () => {
    it("opens the editor when a card is held on a touch screen", () => {
      vi.useFakeTimers();
      render(<Dashboard />);
      fireEvent.pointerDown(screen.getByText("eggs content"), { pointerType: "touch", clientX: 10, clientY: 10 });
      act(() => vi.advanceTimersByTime(500));
      expect(screen.getAllByRole("button", { name: /^Remove / })).toHaveLength(DEFAULT_ORDER.length);
      expect(editor()).toBeInTheDocument();
    });
  });

  describe("loading a saved layout", () => {
    const html = document.documentElement;

    function Page() {
      return (
        <div data-dashboard>
          <Dashboard />
        </div>
      );
    }

    /** The inline script in app/layout.tsx, which runs before paint on a full page load. */
    function runLayoutScript() {
      if (localStorage.getItem(LAYOUT_STORAGE_KEY)) html.setAttribute(PENDING_ATTRIBUTE, "");
    }

    afterEach(() => html.removeAttribute(PENDING_ATTRIBUTE));

    /** Records, synchronously, what was on screen whenever the skeleton was dropped. */
    function watchReveal(container: HTMLElement) {
      const orderWhenRevealed: (string | undefined)[][] = [];
      const removeAttribute = Element.prototype.removeAttribute;
      vi.spyOn(Element.prototype, "removeAttribute").mockImplementation(function (this: Element, name: string) {
        if (this === html && name === PENDING_ATTRIBUTE) orderWhenRevealed.push(renderedOrder(container));
        return removeAttribute.call(this, name);
      });
      return orderWhenRevealed;
    }

    function hydratePage() {
      const container = document.createElement("div");
      container.innerHTML = renderToString(<Page />);
      document.body.appendChild(container);
      runLayoutScript();
      const orderWhenRevealed = watchReveal(container);
      render(<Page />, { container, hydrate: true });
      return { container, orderWhenRevealed };
    }

    it("server-renders the default order, even with a saved layout", () => {
      saveLayout(["eggs", "raids"]);
      const server = document.createElement("div");
      server.innerHTML = renderToString(<Page />);
      expect(renderedOrder(server)).toEqual([...DEFAULT_ORDER]);
    });

    it("keeps the skeleton until the saved layout is on screen", async () => {
      saveLayout(["eggs", "raids", "welcome"]);
      const { container, orderWhenRevealed } = hydratePage();
      await act(async () => {});
      expect(html.hasAttribute(PENDING_ATTRIBUTE)).toBe(false);
      expect(renderedOrder(container)).toEqual(["eggs", "raids", "welcome"]);
      expect(orderWhenRevealed).toEqual([["eggs", "raids", "welcome"]]);
    });

    it("has no skeleton for visitors with the default layout", async () => {
      hydratePage();
      await act(async () => {});
      expect(html.hasAttribute(PENDING_ATTRIBUTE)).toBe(false);
    });

    it("drops the skeleton when reached by client-side navigation", () => {
      saveLayout(["eggs", "raids"]);
      runLayoutScript();
      const { container } = render(<Page />);
      expect(renderedOrder(container)).toEqual(["eggs", "raids"]);
      expect(html.hasAttribute(PENDING_ATTRIBUTE)).toBe(false);
    });
  });
});
