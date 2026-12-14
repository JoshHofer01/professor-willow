import Image from "next/image";
import React from "react";
import { getResearch } from "@/utils/getResearch";
import ErrorPage from "../ErrorPage";
import { EmptyState } from "../EmptyState";
import { PageKey } from "../PageKey";
import { ResearchBrowser } from "./ResearchBrowser";

const ResearchDisplay = async () => {
  const researchResult = await getResearch();

  if (!researchResult) {
    return <ErrorPage />;
  }

  const { research } = researchResult;
  if (!research.length) return <EmptyState>No research tasks listed right now</EmptyState>;

  return (
    <ResearchBrowser tasks={research}>
      <PageKey
        items={[
          {
            symbol: <Image src="/GoldSparkles.png" width={16} height={16} alt="Gold sparkles" />,
            meaning: "Can be shiny",
          },
          {
            symbol: <span className="text-xs text-muted-foreground">CP 637</span>,
            meaning: "The CP of a perfect (100% IV) encounter",
          },
          {
            symbol: <span className="text-xs font-semibold text-muted-foreground">Tap</span>,
            meaning: "Open that Pokémon's Pokédex page",
          },
        ]}
      />
    </ResearchBrowser>
  );
};

export default ResearchDisplay;
