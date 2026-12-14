// @vitest-environment node
import { describe, expect, it } from "vitest";
import { getPkmnImgUrl } from "./getPkmnImgUrl";
import { shinyFromDex, shinyFromImage, toShinyIconUrl, windowKey } from "./shinyTiles";

describe("windowKey", () => {
  it("drops seconds and milliseconds so sources agree", () => {
    expect(windowKey("2026-11-21T14:00:00")).toBe("2026-11-21T14:00");
    expect(windowKey("2026-11-21T14:00:00.000")).toBe("2026-11-21T14:00");
    expect(windowKey("2026-11-21T14:00")).toBe("2026-11-21T14:00");
  });

  it("keeps UTC times distinct from local ones", () => {
    expect(windowKey("2027-02-19T01:00:00.000Z")).toBe("2027-02-19T01:00Z");
    expect(windowKey("2027-02-19T01:00:00.000Z")).not.toBe(windowKey("2027-02-19T01:00:00"));
  });

  it("leaves other formats alone", () => {
    expect(windowKey("2026-11-21T14:00:00+09:00")).toBe("2026-11-21T14:00:00+09:00");
    expect(windowKey("")).toBe("");
  });
});

describe("toShinyIconUrl", () => {
  const cdn = "https://cdn.leekduck.com/assets/img/pokemon_icons";

  it("handles LeekDuck's pokemon_icon names, including forms", () => {
    expect(toShinyIconUrl(`${cdn}/pokemon_icon_050_61.png`)).toBe(`${cdn}/pokemon_icon_050_61_shiny.png`);
    expect(toShinyIconUrl(`${cdn}/pokemon_icon_133_00_11.png`)).toBe(
      `${cdn}/pokemon_icon_133_00_11_shiny.png`,
    );
  });

  it("handles LeekDuck's pm….icon names, including forms", () => {
    expect(toShinyIconUrl(`${cdn}/pm810.icon.png`)).toBe(`${cdn}/pm810.s.icon.png`);
    expect(toShinyIconUrl(`${cdn}/pm222.fSPRING_2026.icon.png`)).toBe(`${cdn}/pm222.fSPRING_2026.s.icon.png`);
  });

  it("doesn't change URLs that are already shiny", () => {
    expect(toShinyIconUrl(`${cdn}/pokemon_icon_522_00_shiny.png`)).toBe(`${cdn}/pokemon_icon_522_00_shiny.png`);
    expect(toShinyIconUrl(`${cdn}/pm728.s.icon.png`)).toBe(`${cdn}/pm728.s.icon.png`);
  });

  it("doesn't guess for unknown naming schemes", () => {
    // Placeholder costume art has no shiny copy on the CDN (it 404s).
    const temp = `${cdn}/pokemon_icon_025_tour2027_elio_cap_temp.png`;
    expect(toShinyIconUrl(temp)).toBe(temp);
    const other = `${cdn}/0999_001_uk_n_00000000_f_r.png`;
    expect(toShinyIconUrl(other)).toBe(other);
  });
});

describe("shinyFromDex", () => {
  it("links indexed Pokémon and uses their shiny sprite", () => {
    const tile = shinyFromDex(624, "Pawniard", "2026-11-21T14:00:00.000", "2026-11-21T17:00:00.000", "CD");
    expect(tile).toMatchObject({
      id: "624-2026-11-21T14:00",
      name: "Pawniard",
      href: "/pokemon/pawniard",
      eventName: "CD",
    });
    expect(decodeURIComponent(tile.image)).toContain(getPkmnImgUrl(624, true));
  });

  it("has no link for a dex number missing from the index", () => {
    expect(shinyFromDex(99999, "Missingno", "2026-01-01T00:00", "2026-01-02T00:00").href).toBeNull();
  });
});

describe("shinyFromImage", () => {
  it("uses the given image through the image proxy and has no link", () => {
    const tile = shinyFromImage("Alolan Vulpix", "https://example.test/vulpix.png", "2026-12-12T14:00:00", "x");
    expect(tile.id).toBe("Alolan Vulpix-2026-12-12T14:00");
    expect(tile.href).toBeNull();
    expect(tile.image).toMatch(/^https:\/\/wsrv\.nl\/\?url=/);
    expect(decodeURIComponent(tile.image)).toContain("https://example.test/vulpix.png");
  });
});
