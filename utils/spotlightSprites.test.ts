// @vitest-environment node
import { describe, expect, it } from "vitest";
import { makeEvent } from "@/test/fixtures/events";
import { getPkmnImgUrl } from "./getPkmnImgUrl";
import { withSpotlightSprites } from "./spotlightSprites";

const leekDuck = (n: number) => `https://cdn.leekduck.com/assets/img/pokemon_icons/pm${n}.icon.png`;

describe("withSpotlightSprites", () => {
  it("uses the site's sprite for indexed Pokémon, including the featured list", () => {
    const [event] = withSpotlightSprites([
      makeEvent({
        extraData: {
          spotlight: {
            name: "Plusle",
            image: leekDuck(311),
            canBeShiny: true,
            bonus: "2× Catch Candy",
            list: [
              { name: "Plusle", image: leekDuck(311), canBeShiny: true },
              { name: "Minun", image: leekDuck(312), canBeShiny: true },
            ],
          },
        },
      }),
    ]);
    expect(event.extraData?.spotlight?.image).toBe(getPkmnImgUrl(311));
    expect(event.extraData?.spotlight?.list?.map((p) => p.image)).toEqual([getPkmnImgUrl(311), getPkmnImgUrl(312)]);
    expect(event.extraData?.spotlight?.bonus).toBe("2× Catch Candy");
  });

  it("keeps LeekDuck's image for Pokémon the index doesn't know", () => {
    const [event] = withSpotlightSprites([
      makeEvent({
        extraData: { spotlight: { name: "Galarian Ponyta", image: leekDuck(77), canBeShiny: true, bonus: "2× XP" } },
      }),
    ]);
    expect(event.extraData?.spotlight?.image).toBe(leekDuck(77));
  });

  it("leaves other events untouched", () => {
    const plain = makeEvent({});
    expect(withSpotlightSprites([plain])).toEqual([plain]);
  });
});
