import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EventAvailabilityData } from "@/utils/availabilityTypes";
import { EventAvailability } from "./EventAvailability";

// 18 Dec 2026, 14:00 UTC (the suite runs in UTC unless a test changes TZ).
const NOW = new Date("2026-12-18T14:00:00.000Z");

const event = (eventID: string, start: string, end: string, label = "Charizard"): EventAvailabilityData => ({
  eventID,
  name: eventID.replace(/-/g, " "),
  start,
  end,
  entries: [{ section: "Raids", label, canBeShiny: false, image: null }],
});

const clone = event("clone-special-raid-day-2026", "2026-12-19T00:00:00.000", "2026-12-19T23:59:00.000");
const live = event("live-event", "2026-12-17T10:00:00.000", "2026-12-20T20:00:00.000");
const farOff = event("far-off", "2027-02-27T10:00:00.000", "2027-02-28T18:00:00.000");
const ended = event("ended", "2026-12-12T14:00:00.000", "2026-12-13T17:00:00.000");

function renderAt(now: Date, events: EventAvailabilityData[]) {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  return render(<EventAvailability events={events} />);
}

afterEach(() => {
  delete process.env.TZ;
  process.env.TZ = "UTC";
});

describe("EventAvailability", () => {
  it("counts down to an upcoming event and links to it", () => {
    renderAt(NOW, [clone]);
    expect(screen.getByRole("heading", { name: "Events" })).toBeInTheDocument();
    expect(screen.getByText("Charizard · Raids")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "clone special raid day 2026" })).toHaveAttribute(
      "href",
      "/events/clone-special-raid-day-2026",
    );
    expect(screen.getByText("Starts in 10 h 0 m")).toBeInTheDocument();
  });

  it("says when a live event ends", () => {
    renderAt(NOW, [live]);
    expect(screen.getByText("Live · ends in 2 d 6 h")).toBeInTheDocument();
  });

  it("lists live events before upcoming ones", () => {
    renderAt(NOW, [clone, live]);
    const rows = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(rows[0]).toContain("live event");
    expect(rows[1]).toContain("clone special raid day 2026");
  });

  it("hides events more than 30 days away and ones that have ended", () => {
    const { container } = renderAt(NOW, [farOff, ended]);
    expect(container).toBeEmptyDOMElement();
  });

  it("marks entries that can be shiny", () => {
    renderAt(NOW, [{ ...clone, entries: [{ section: "Wild spawns", label: "Eevee", canBeShiny: true, image: null }] }]);
    expect(screen.getByText(/Can be shiny/)).toBeInTheDocument();
  });

  it("reads local event times in the viewer's time zone", () => {
    process.env.TZ = "Asia/Tokyo";
    // 18 Dec 14:00 UTC is 23:00 in Tokyo: the event starts at local midnight, an hour away.
    renderAt(NOW, [clone]);
    expect(screen.getByText("Starts in 1 h 0 m")).toBeInTheDocument();
  });

  it("moves on as time passes", () => {
    renderAt(NOW, [clone]);
    act(() => vi.advanceTimersByTime(11 * 60 * 60 * 1000));
    expect(screen.getByText(/^Live · ends in/)).toBeInTheDocument();
  });

  it("renders nothing on the server, so no time is baked into cached HTML", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    expect(renderToString(<EventAvailability events={[clone, live]} />)).toBe("");
  });

  it("can be given a heading for the family box", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    render(<EventAvailability events={[clone]} heading="Charmander in events" headingLevel="h4" />);
    expect(screen.getByRole("heading", { level: 4, name: "Charmander in events" })).toBeInTheDocument();
  });
});
