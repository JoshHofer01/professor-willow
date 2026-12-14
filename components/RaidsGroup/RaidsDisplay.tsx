import React from "react";
import Image from "next/image";
import { getRaids } from "@/utils/getRaids";
import { MapRaidLists } from "./MapRaidsBattles";
import ErrorPage from "../ErrorPage";
import { EmptyState } from "../EmptyState";
import { PageKey } from "../PageKey";

/** Explains the icons and numbers on raid boss cards. */
export function RaidKey() {
  return (
    <PageKey
      className="mb-6"
      items={[
        {
          symbol: (
            <>
              <Image src="/weather/sunny.webp" width={20} height={20} alt="" />
              <Image src="/weather/rainy.webp" width={20} height={20} alt="" />
            </>
          ),
          label: "Weather icons",
          meaning: "Weather that boosts this boss",
        },
        {
          symbol: <Image src="/GoldSparkles.png" width={16} height={16} alt="Gold sparkles" />,
          meaning: "Can be shiny",
        },
        {
          symbol: <Image src="/Shadow.png" width={18} height={18} alt="Shadow icon" />,
          meaning: "Shadow raid",
        },
        {
          symbol: <span className="text-xs font-bold text-muted-foreground">WB</span>,
          label: "WB",
          meaning: "Perfect (100% IV) CP when weather boosted",
        },
      ]}
    />
  );
}

const RaidsDisplay = async () => {
  const raids = await getRaids();

  if (!raids) return <ErrorPage />;

  const { tier5 = [], tier3 = [], tier1 = [], mega = [] } = raids;

  const raidTiers = [
    { tier: "5", items: tier5 },
    { tier: "4", label: "Mega", items: mega },
    { tier: "3", items: tier3 },
    { tier: "1", items: tier1 },
  ];

  if (raidTiers.every((tier) => tier.items.length === 0)) {
    return <EmptyState>No raid bosses right now</EmptyState>;
  }

  return (
    <>
      <RaidKey />
      <MapRaidLists tiers={raidTiers} />
    </>
  );
};

export default RaidsDisplay;
