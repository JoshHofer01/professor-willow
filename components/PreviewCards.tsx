// Link-preview layouts for next/og's ImageResponse (Satori): inline styles
// only, flexbox only, explicit `display: "flex"` on every element with more
// than one child, and sized images. Text uses next/og's bundled Geist Regular.
import type { PokemonCard } from "@/utils/previewCards";
import { formatMultiplier } from "@/utils/typeEffectiveness";

const COLORS = {
  background: "#1b2030",
  panel: "#272c3a",
  text: "#f8fafc",
  muted: "#a3a8b8",
  cyan: "#4fd8e6",
  lime: "#9bd24a",
};

/** pokemonTypeColorMap's Tailwind colours as hex, since Satori can't read classes. */
export const TYPE_HEX: Record<string, string> = {
  Normal: "#9ca3af",
  Fire: "#ef4444",
  Water: "#3b82f6",
  Grass: "#22c55e",
  Electric: "#facc15",
  Ice: "#bfdbfe",
  Fighting: "#b91c1c",
  Poison: "#a855f7",
  Ground: "#ca8a04",
  Flying: "#a5b4fc",
  Psychic: "#ec4899",
  Bug: "#84cc16",
  Rock: "#a16207",
  Ghost: "#7e22ce",
  Dragon: "#4338ca",
  Dark: "#374151",
  Steel: "#6b7280",
  Fairy: "#f9a8d4",
};

/** Light badges get dark text so they stay readable. */
const DARK_TEXT = new Set(["Electric", "Ice", "Flying", "Fairy", "Grass", "Bug", "Ground", "Normal"]);

function TypeBadge({ type, suffix = "", fontSize = 30 }: { type: string; suffix?: string; fontSize?: number }) {
  return (
    <div
      style={{
        display: "flex",
        padding: "6px 16px",
        borderRadius: 12,
        fontSize,
        whiteSpace: "nowrap",
        background: TYPE_HEX[type] ?? "#9ca3af",
        color: DARK_TEXT.has(type) ? "#111827" : "#ffffff",
      }}
    >
      {`${type}${suffix}`}
    </div>
  );
}

function Brand() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 24, color: COLORS.muted }}>
      <div style={{ display: "flex", width: 12, height: 12, borderRadius: 6, background: COLORS.lime }} />
      <div style={{ display: "flex", whiteSpace: "nowrap" }}>professorwillow.me · Pokémon GO companion</div>
    </div>
  );
}

/** A Pokémon's preview: its art, number, types, raid CPs and weaknesses. */
export function PokemonPreview({ card, art }: { card: PokemonCard; art: string | null }) {
  return (
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: COLORS.background,
        color: COLORS.text,
        padding: 48,
        gap: 40,
      }}
    >
      <div
        style={{
          display: "flex",
          width: 420,
          height: 534,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 32,
          background: COLORS.panel,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders a plain <img>; next/image can't run here. */}
        {art && <img src={art} alt="" width={380} height={380} style={{ width: 380, height: 380, objectFit: "contain" }} />}
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", fontSize: 30, color: COLORS.muted }}>{`#${card.dexNr} · Gen ${card.generation}`}</div>
          <div style={{ display: "flex", fontSize: 84, lineHeight: 1.05 }}>{card.name}</div>
          <div style={{ display: "flex", gap: 14 }}>
            {card.types.map((type) => (
              <TypeBadge key={type} type={type} />
            ))}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", fontSize: 32, color: COLORS.cyan, whiteSpace: "nowrap" }}>
            {`Hundo CP ${card.raidCp.max} · ${card.boostedCp.max} boosted`}
          </div>
          {card.weakTo.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", fontSize: 24, color: COLORS.muted }}>Weak to</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                {card.weakTo.map(({ type, multiplier }) => (
                  <TypeBadge key={type} type={type} suffix={` ×${formatMultiplier(multiplier)}`} fontSize={26} />
                ))}
              </div>
            </div>
          )}
        </div>
        <Brand />
      </div>
    </div>
  );
}

/** An event's preview: its banner behind its type, name and dates. */
export function EventPreview({
  card,
  banner,
}: {
  card: { name: string; heading: string; dates: string };
  banner: string | null;
}) {
  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: "100%",
        height: "100%",
        background: COLORS.background,
        color: COLORS.text,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders a plain <img>; next/image can't run here. */}
      {banner && <img src={banner} alt="" width={1200} height={630} style={{ position: "absolute", width: 1200, height: 630, objectFit: "cover" }} />}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          gap: 20,
          position: "absolute",
          left: 0,
          top: 0,
          width: 1200,
          height: 630,
          padding: 56,
          backgroundImage: "linear-gradient(to bottom, rgba(27,32,48,0) 20%, rgba(27,32,48,0.92) 68%)",
        }}
      >
        <div style={{ display: "flex" }}>
          <div
            style={{
              display: "flex",
              padding: "6px 18px",
              borderRadius: 12,
              fontSize: 28,
              background: COLORS.cyan,
              color: COLORS.background,
            }}
          >
            {card.heading}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 68, lineHeight: 1.1 }}>{card.name}</div>
        <div style={{ display: "flex", fontSize: 32, color: COLORS.muted }}>{card.dates}</div>
        <Brand />
      </div>
    </div>
  );
}

/** The site's own preview, for anything without a card of its own. */
export function SitePreview() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 24,
        width: "100%",
        height: "100%",
        padding: 80,
        background: COLORS.background,
        color: COLORS.text,
      }}
    >
      <div style={{ display: "flex", fontSize: 96 }}>ProfessorWillow</div>
      <div style={{ display: "flex", fontSize: 40, color: COLORS.cyan }}>
        Pokémon GO events, raids, eggs and more, at a glance
      </div>
      <Brand />
    </div>
  );
}
