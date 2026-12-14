import { EggPoolDisplay } from "@/components/EggsGroup/EggPoolDisplay";
import PageContainer from "@/components/PageContainer";
import { getEggs } from "@/utils/getEggs";
import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Egg Pool | ProfessorWillow",
  description: "Every Pokemon hatching from 1, 2, 5, 7, 10 and 12 km eggs in Pokemon GO, and which can be shiny",
  keywords: ["pokemon go", "egg pool", "pokemon go eggs", "egg hatches", "shiny eggs", "professor willow"],
  openGraph: {
    url: "https://professorwillow.me/eggs",
    type: "website",
    title: "Egg Pool | ProfessorWillow",
  },
};

const Eggs = async () => {
  const groups = await getEggs();
  return (
    <PageContainer
      title="Egg Pool"
      description="What hatches from each egg distance. Gold sparkles mean it can be shiny."
    >
      <EggPoolDisplay groups={groups} />
    </PageContainer>
  );
};

export default Eggs;
