import PageContainer from '@/components/PageContainer'
import RaidsDisplay from '@/components/RaidsGroup/RaidsDisplay';
import React from 'react'
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Current Raid Bosses | ProfessorWillow",
  description: "Every raid boss in Pokemon GO right now, with counters, weather boosts and perfect CPs",
  keywords: ["pokemon go", "raid bosses", "raid counters", "hundo cp", "professor willow"],
  openGraph: {
    url: "https://professorwillow.me/raids",
    type: "website",
    title: "Current Raid Bosses | ProfessorWillow",
  },
};


const Raids = async () => {

  return (
    <PageContainer title='Current Raid Boss Rotation' description='Shows raid bosses except those in raids from a current event.'>
         <RaidsDisplay />
    </PageContainer>
  )
}

export default Raids