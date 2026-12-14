import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import eggsFixture from "@/test/fixtures/eggs.json";
import raidFixture from "@/test/fixtures/raidboss.json";
import rocketFixture from "@/test/fixtures/rocketLineups.json";
import { NOW, makeEvent } from "@/test/fixtures/events";
import { json, mockFetch } from "@/test/mockFetch";
import { EggPokemon, RocketLineup } from "@/interfaces/interfaces";
import { groupEggs } from "@/utils/getEggs";
import { EggPool } from "./EggPool";
import { HundoCPs } from "./HundoCPs";
import { PromoCodes, REDEEM_URL } from "./PromoCodes";
import { RocketLeaders } from "./RocketLeaders";
import { SpotlightHour } from "./SpotlightHour";
import { ThisWeek } from "./ThisWeek";

const RAIDS_URL = "https://pokemon-go-api.github.io/pokemon-go-api/api/raidboss.json";
const HOUR = 60 * 60 * 1000;
const at = (offsetMs: number) => new Date(NOW.getTime() + offsetMs).toISOString();

describe("ThisWeek", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW); // Wed 28 Oct 2026, 12:00 UTC
  });

  it("lists seven days, each with the events starting that day", () => {
    render(
      <ThisWeek
        events={[
          makeEvent({ name: "Raid Hour", eventType: "raid-hour", start: at(6 * HOUR), end: at(7 * HOUR) }),
          makeEvent({ name: "Spotlight", eventType: "pokemon-spotlight-hour", start: at(30 * HOUR), end: at(31 * HOUR) }),
          makeEvent({ name: "Too late", start: at(8 * 24 * HOUR), end: at(9 * 24 * HOUR) }),
        ]}
      />,
    );

    const days = screen.getAllByRole("listitem");
    expect(days).toHaveLength(7);
    expect(within(days[0]).getByText("Today")).toBeInTheDocument();
    expect(within(days[0]).getByText("Raid Hour")).toBeInTheDocument();
    expect(within(days[1]).getByText("Tomorrow")).toBeInTheDocument();
    expect(within(days[1]).getByText("Spotlight")).toBeInTheDocument();
    expect(within(days[2]).getByText("Nothing new")).toBeInTheDocument();
    expect(screen.queryByText("Too late")).not.toBeInTheDocument();
  });

  it("colours each event by its type, like the other event pills", () => {
    render(<ThisWeek events={[makeEvent({ name: "Raid Hour", eventType: "raid-hour", start: at(HOUR) })]} />);
    expect(screen.getByText("Raid Hour")).toHaveClass("bg-red-400");
  });

  it("opens an event's details from its pill", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    render(
      <ThisWeek events={[makeEvent({ name: "Raid Hour", eventType: "raid-hour", start: new Date(Date.now() + HOUR).toISOString() })]} />,
    );
    await user.click(screen.getByText("Raid Hour"));
    const dialog = await screen.findByRole("dialog", { name: "Raid Hour" });
    expect(within(dialog).getByText("Starts in:")).toBeInTheDocument();
  });
});

describe("SpotlightHour", () => {
  const spotlight = (start: number, end: number, list?: { name: string; image: string; canBeShiny: boolean }[]) =>
    makeEvent({
      name: "Bergmite Spotlight Hour",
      eventType: "pokemon-spotlight-hour",
      start: at(start),
      end: at(end),
      extraData: {
        spotlight: { name: "Bergmite", image: "https://example.test/712.png", canBeShiny: true, bonus: "2× Evolution XP", list },
      },
    });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  it("shows the next Spotlight Hour's Pokémon, bonus and start", () => {
    render(<SpotlightHour events={[spotlight(5 * HOUR, 6 * HOUR)]} />);
    expect(screen.getByRole("img", { name: "Bergmite" })).toBeInTheDocument();
    expect(screen.getByText("2× Evolution XP")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Possible Shiny" })).toBeInTheDocument();
    expect(screen.queryByText("Live now")).not.toBeInTheDocument();
  });

  it("marks one that's on now", () => {
    render(<SpotlightHour events={[spotlight(-HOUR / 2, HOUR / 2)]} />);
    expect(screen.getByText("Live now")).toBeInTheDocument();
  });

  it("shows every featured Pokémon", () => {
    const list = [
      { name: "Plusle", image: "https://example.test/311.png", canBeShiny: true },
      { name: "Minun", image: "https://example.test/312.png", canBeShiny: false },
    ];
    render(<SpotlightHour events={[spotlight(HOUR, 2 * HOUR, list)]} />);
    expect(screen.getByRole("img", { name: "Plusle" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Minun" })).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "Possible Shiny" })).toHaveLength(1);
  });

  it("opens the event as upcoming, not ended", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    const soon = (hours: number) => new Date(Date.now() + hours * HOUR).toISOString();
    const event = makeEvent({
      name: "Bergmite Spotlight Hour",
      eventType: "pokemon-spotlight-hour",
      start: soon(5),
      end: soon(6),
      extraData: { spotlight: { name: "Bergmite", image: "https://example.test/712.png", canBeShiny: true, bonus: "2× Evolution XP" } },
    });
    render(<SpotlightHour events={[event]} />);
    await user.click(screen.getByText("2× Evolution XP"));
    const dialog = await screen.findByRole("dialog", { name: "Bergmite Spotlight Hour" });
    expect(within(dialog).getByText("Starts in:")).toBeInTheDocument();
    expect(within(dialog).queryByText("Ended")).not.toBeInTheDocument();
  });

  it("says when none is scheduled", () => {
    render(<SpotlightHour events={[spotlight(-3 * HOUR, -2 * HOUR)]} />);
    expect(screen.getByText("No Spotlight Hour scheduled")).toBeInTheDocument();
  });
});

describe("PromoCodes", () => {
  const withCode = (code: string, end = at(24 * HOUR)) =>
    makeEvent({ name: "adidas × Pokémon Timed Research", end, extraData: { promocodes: [code] } });

  it("lists active codes and links to Niantic's redemption page", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    render(<PromoCodes events={[withCode("ADIDASxPOKEMON"), withCode("EXPIRED", at(-HOUR))]} />);
    expect(screen.getByText("ADIDASxPOKEMON")).toBeInTheDocument();
    expect(screen.queryByText("EXPIRED")).not.toBeInTheDocument();
    const redeem = screen.getByRole("link", { name: /redeem/i });
    expect(redeem).toHaveAttribute("href", REDEEM_URL);
    expect(redeem).toHaveAttribute("target", "_blank");
    expect(redeem).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });

  it("copies a code to the clipboard", async () => {
    const user = userEvent.setup();
    render(<PromoCodes events={[withCode("ADIDASxPOKEMON", new Date(Date.now() + HOUR).toISOString())]} />);
    await user.click(screen.getByRole("button", { name: "Copy code ADIDASxPOKEMON" }));
    expect(await navigator.clipboard.readText()).toBe("ADIDASxPOKEMON");
    expect(screen.getByText("Copied")).toBeInTheDocument();
  });

  it("says so when copying fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    render(<PromoCodes events={[withCode("ADIDASxPOKEMON", new Date(Date.now() + HOUR).toISOString())]} />);
    await user.click(screen.getByRole("button", { name: "Copy code ADIDASxPOKEMON" }));
    expect(await screen.findByText("Copy failed")).toBeInTheDocument();
  });

  it("shows an empty state without codes, but still links to redeem", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    render(<PromoCodes events={[makeEvent({})]} />);
    expect(screen.getByText("No promo codes right now")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /redeem/i })).toBeInTheDocument();
  });
});

describe("EggPool", () => {
  const groups = groupEggs(eggsFixture as EggPokemon[]);

  it("starts on the shortest distance and switches between them", async () => {
    const user = userEvent.setup();
    render(<EggPool groups={groups} />);
    const first = groups[0];
    expect(screen.getByRole("button", { name: "1 km" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("img", { name: first.eggs[0].name })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "12 km" }));
    expect(screen.getByRole("button", { name: "12 km" })).toHaveAttribute("aria-pressed", "true");
    const twelve = groups.find((g) => g.eggType === "12 km")!;
    expect(screen.getByRole("img", { name: twelve.eggs[0].name })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: first.eggs[0].name })).not.toBeInTheDocument();
  });

  it("links each Pokémon to its Pokédex page when it has one", () => {
    const linked = groupEggs([
      { ...(eggsFixture[0] as EggPokemon), name: "Bulbasaur", href: "/pokemon/bulbasaur" },
      { ...(eggsFixture[1] as EggPokemon), name: "Missingno", href: null },
    ]);
    render(<EggPool groups={linked} />);
    expect(screen.getByRole("link", { name: /Bulbasaur/ })).toHaveAttribute("href", "/pokemon/bulbasaur");
    expect(screen.queryByRole("link", { name: /Missingno/ })).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Missingno" })).toBeInTheDocument();
  });

  it("labels Adventure Sync and gift eggs separately", async () => {
    const user = userEvent.setup();
    render(<EggPool groups={groups} />);
    await user.click(screen.getByRole("button", { name: "5 km" }));
    expect(screen.getByText("Adventure Sync rewards")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "7 km" }));
    expect(screen.getByText("From gifts")).toBeInTheDocument();
  });

  it("shows an empty state when the feed is down", () => {
    render(<EggPool groups={null} />);
    expect(screen.getByText("Egg data is unavailable")).toBeInTheDocument();
  });
});

describe("RocketLeaders", () => {
  const leaders = (rocketFixture as RocketLineup[]).filter((l) => !/grunt/i.test(l.title));

  it("lists each leader with the shadow Pokémon they leave to catch", () => {
    render(<RocketLeaders leaders={leaders} />);
    const rows = screen.getAllByRole("listitem");
    expect(rows.map((row) => within(row).getByText(/^(Giovanni|Cliff|Arlo|Sierra)$/).textContent)).toEqual([
      "Giovanni",
      "Cliff",
      "Arlo",
      "Sierra",
    ]);
    expect(within(rows[0]).getByRole("img", { name: "Shadow Zekrom" })).toBeInTheDocument();
    expect(within(rows[1]).getByRole("img", { name: "Shadow Cubone" })).toBeInTheDocument();
  });

  it("links the catchable Pokémon to the Pokédex", () => {
    const withLinks = leaders.map((leader) => ({
      ...leader,
      thirdPokemon: leader.thirdPokemon.map((p) => ({ ...p, href: `/pokemon/${p.name.toLowerCase()}` })),
    }));
    render(<RocketLeaders leaders={withLinks} />);
    expect(screen.getByRole("link", { name: /Shadow Zekrom/ })).toHaveAttribute("href", "/pokemon/zekrom");
  });

  it("shows an empty state when the feed is down", () => {
    render(<RocketLeaders leaders={null} />);
    expect(screen.getByText("Rocket line-ups are unavailable")).toBeInTheDocument();
  });
});

describe("HundoCPs", () => {
  it("shows each Tier 5 and Mega boss's perfect CPs", async () => {
    mockFetch({ [RAIDS_URL]: json(raidFixture) });
    render(await HundoCPs());

    const boss = raidFixture.currentList.lvl5[0];
    const row = screen.getByRole("rowheader", { name: boss.names.English }).closest("tr")!;
    expect(within(row).getByText(String(boss.cpRange[1]))).toBeInTheDocument();
    expect(within(row).getByText(String(boss.cpRangeBoost[1]))).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Tier 5" })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Mega" })).toBeInTheDocument();
  });

  it("links each boss to its Pokédex page", async () => {
    mockFetch({ [RAIDS_URL]: json(raidFixture) });
    render(await HundoCPs());
    const boss = raidFixture.currentList.lvl5[0];
    expect(screen.getByRole("link", { name: boss.names.English })).toHaveAttribute(
      "href",
      `/pokemon/${boss.id.toLowerCase()}`,
    );
  });

  it("shows an empty state when raid data is unavailable", async () => {
    mockFetch({ [RAIDS_URL]: new TypeError("fetch failed") });
    render(await HundoCPs());
    expect(screen.getByText("Raid data is unavailable")).toBeInTheDocument();
  });
});
