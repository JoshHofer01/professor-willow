import React from 'react';
import Image from 'next/image';
import { getMaxBattles } from '@/utils/getRaids';
import { MapBattleLists } from './MapRaidsBattles';
import ErrorPage from '../ErrorPage';
import { EmptyState } from '../EmptyState';
import { PageKey } from '../PageKey';

const BattlesDisplay = async () => {

  const battles = await getMaxBattles();
  if (!battles) {
    return <ErrorPage />;
  }

  const { tier1, tier2, tier3, tier4, tier5, tier6, maxBattleCount } = battles;

  if (maxBattleCount === 0) {
    return <EmptyState>No Max Battles right now. Check back soon!</EmptyState>;
  }

  const maxBattleTiers = [
    { tier: '6', items: tier6 },
    { tier: '5', items: tier5 },
    { tier: '4', items: tier4 },
    { tier: '3', items: tier3 },
    { tier: '2', items: tier2 },
    { tier: '1', items: tier1 },
  ];

  return (
    <>
      <PageKey
        className="mb-6"
        items={[
          {
            symbol: <Image src="/GoldSparkles.png" width={16} height={16} alt="Gold sparkles" />,
            meaning: 'Can be shiny',
          },
          {
            symbol: <span className="text-xs font-bold text-muted-foreground">100% CP</span>,
            meaning: 'The CP of a perfect (100% IV) catch',
          },
        ]}
      />
      <MapBattleLists tiers={maxBattleTiers} />
    </>
  );
};

export default BattlesDisplay;
