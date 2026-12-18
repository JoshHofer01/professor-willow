import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeEvent } from "@/test/fixtures/events";
import { json, mockFetch } from "@/test/mockFetch";
import EventsPage from "./page";

vi.mock("add-to-calendar-button-react", () => ({
  AddToCalendarButton: () => <div data-testid="add-to-calendar" />,
}));

const EVENTS_URL = "https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/events.json";

describe("/events", () => {
  it("offers calendar subscriptions below the overview", async () => {
    mockFetch({ [EVENTS_URL]: json([makeEvent()]) });
    render(await EventsPage());
    expect(screen.getByRole("heading", { level: 1, name: "Events Overview" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Subscribe to events" })).toBeInTheDocument();
  });

  it("still offers subscriptions when the events feed is down", async () => {
    mockFetch({ [EVENTS_URL]: new TypeError("fetch failed") });
    render(await EventsPage());
    expect(screen.getByRole("region", { name: "Subscribe to events" })).toBeInTheDocument();
  });
});
