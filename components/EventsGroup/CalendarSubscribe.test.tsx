import { act, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CALENDAR_FEEDS } from "@/utils/calendar";
import { CalendarSubscribe, googleCalendarUrl, webcalUrl } from "./CalendarSubscribe";
import { CopyLinkButton } from "./CopyLinkButton";

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
}

afterEach(() => {
  if (originalClipboard) Object.defineProperty(navigator, "clipboard", originalClipboard);
  else delete (navigator as { clipboard?: unknown }).clipboard;
});

describe("feed addresses", () => {
  it("uses webcal:// for Apple Calendar and Outlook", () => {
    expect(webcalUrl("raids.ics")).toBe("webcal://professorwillow.me/calendar/raids.ics");
  });

  it("passes the webcal address to Google Calendar, encoded", () => {
    expect(googleCalendarUrl("raids.ics")).toBe(
      "https://calendar.google.com/calendar/r?cid=webcal%3A%2F%2Fprofessorwillow.me%2Fcalendar%2Fraids.ics",
    );
  });
});

describe("CalendarSubscribe", () => {
  it("is a section with a row for every feed", () => {
    render(<CalendarSubscribe />);
    const section = screen.getByRole("region", { name: "Subscribe to events" });
    expect(within(section).getAllByRole("listitem")).toHaveLength(Object.keys(CALENDAR_FEEDS).length);
  });

  it("links each feed for Apple, Outlook and Google, with names saying which feed", () => {
    render(<CalendarSubscribe />);
    expect(screen.getByRole("link", { name: "Subscribe to Community Days in Apple Calendar or Outlook" })).toHaveAttribute(
      "href",
      "webcal://professorwillow.me/calendar/community-days.ics",
    );
    const google = screen.getByRole("link", { name: "Subscribe to Spotlight Hours in Google Calendar" });
    expect(google).toHaveAttribute("href", googleCalendarUrl("spotlight-hours.ics"));
    expect(google).toHaveAttribute("target", "_blank");
  });

  it("says what's left out and that times follow the player's time zone", () => {
    render(<CalendarSubscribe />);
    expect(screen.getByText(/Times follow your own time zone/)).toHaveTextContent("Seasons, GO Passes and long research are left out.");
  });
});

describe("CopyLinkButton", () => {
  it("copies the https link and says so, then resets", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(() => Promise.resolve());
    stubClipboard(writeText);
    render(<CopyLinkButton url="https://professorwillow.me/calendar/raids.ics" label="Raids" />);

    await act(async () => screen.getByRole("button", { name: "Copy the Raids calendar link" }).click());

    expect(writeText).toHaveBeenCalledWith("https://professorwillow.me/calendar/raids.ics");
    expect(screen.getByRole("button")).toHaveTextContent("Copied");
    expect(screen.getByRole("status")).toHaveTextContent("Raids calendar link copied");

    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole("button")).toHaveTextContent("Copy link");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("says when copying fails", async () => {
    stubClipboard(() => Promise.reject(new Error("denied")));
    render(<CopyLinkButton url="https://professorwillow.me/calendar/raids.ics" label="Raids" />);

    await act(async () => screen.getByRole("button").click());

    expect(screen.getByRole("button")).toHaveTextContent("Couldn't copy");
    expect(screen.getByRole("status")).toHaveTextContent("Couldn't copy the link");
  });

  it("says copying failed where there's no clipboard", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    render(<CopyLinkButton url="https://professorwillow.me/calendar/raids.ics" label="Raids" />);

    await act(async () => screen.getByRole("button").click());

    expect(screen.getByRole("button")).toHaveTextContent("Couldn't copy");
  });
});
