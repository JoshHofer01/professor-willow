import PageContainer from "@/components/PageContainer";
import { RocketLineupsDisplay } from "@/components/RocketGroup/RocketLineupsDisplay";
import { getRocketLineups } from "@/utils/getRocketLineups";
import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Team GO Rocket Line-ups | ProfessorWillow",
  description: "Current Team GO Rocket line-ups for Giovanni, Cliff, Arlo, Sierra and every grunt in Pokemon GO",
  keywords: ["pokemon go", "team go rocket", "giovanni", "rocket leaders", "rocket grunts", "shadow pokemon", "professor willow"],
  openGraph: {
    url: "https://professorwillow.me/rocket",
    type: "website",
    title: "Team GO Rocket Line-ups | ProfessorWillow",
  },
};

const Rocket = async () => {
  const lineups = await getRocketLineups();
  return (
    <PageContainer
      title="Team GO Rocket Line-ups"
      description="Who each member battles with, and the shadow Pokémon you can catch afterwards."
    >
      <RocketLineupsDisplay lineups={lineups} />
    </PageContainer>
  );
};

export default Rocket;
