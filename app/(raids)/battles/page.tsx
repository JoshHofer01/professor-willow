import PageContainer from "@/components/PageContainer";
import BattlesDisplay from "@/components/RaidsGroup/BattlesDisplay";
import React from "react";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Max Battles | ProfessorWillow",
  description: "Every Max Battle boss in Pokemon GO right now, with perfect CPs",
  keywords: ["pokemon go", "max battles", "dynamax", "gigantamax", "professor willow"],
  openGraph: {
    url: "https://professorwillow.me/battles",
    type: "website",
    title: "Max Battles | ProfessorWillow",
  },
};


const MaxBattles = async () => {
  return (
    <PageContainer title="Current Max Battle Rotation" description="Shows bosses except those in battles from a current event.">
      <BattlesDisplay />
    </PageContainer>
  );
};

export default MaxBattles;
