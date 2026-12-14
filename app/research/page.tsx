import PageContainer from "@/components/PageContainer";
import ResearchDisplay from "@/components/ResearchComponents/ResearchDisplay";
import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Research Tasks & Rewards | ProfessorWillow",
  description: "Every current Field Research task in Pokemon GO that rewards a Pokemon encounter",
  keywords: ["pokemon go", "field research", "research tasks", "research rewards", "professor willow"],
  openGraph: {
    url: "https://professorwillow.me/research",
    type: "website",
    title: "Research Tasks & Rewards | ProfessorWillow",
  },
};

const Research = () => {
  return (
    <PageContainer
      title="Research Tasks & Rewards"
      description="Field Research tasks that reward a Pokémon encounter, with each Pokémon’s perfect CP."
    >
      <ResearchDisplay />
    </PageContainer>
  );
};

export default Research;
