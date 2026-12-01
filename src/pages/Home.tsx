import React, { useState, useEffect, useRef } from 'react';
import Player from '../components/Player';
import LiveChat from '../components/LiveChat';
import NowNextCard from '../components/NowNextCard';
import BreakingTicker from '../components/BreakingTicker';
import ScheduleStrip from '../components/ScheduleStrip';
import NewsSection from '../components/NewsSection';
import AdvertBanner from '../components/AdvertBanner';
import RadioStrip from '../components/RadioStrip';
import WatchAnywhere from '../components/WatchAnywhere';
import SponsorsRow from '../components/SponsorsRow';
import MiniPlayer from '../components/MiniPlayer';

export const Home: React.FC = () => {
  const [playerElement, setPlayerElement] = useState<HTMLElement | null>(null);
  const [showMiniPlayer, setShowMiniPlayer] = useState(false);

  useEffect(() => {
    if (!playerElement) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowMiniPlayer(!entry.isIntersecting),
      { threshold: 0.15 }
    );
    observer.observe(playerElement);
    return () => observer.disconnect();
  }, [playerElement]);

  const handleScrollToPlayer = () => {
    playerElement?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main className="min-h-screen bg-white dark:bg-[#070709] light:bg-white">
      {/* Hero: Player + Live Comments */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-6 bg-white dark:bg-transparent light:bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 flex flex-col">
            <Player onRegisterIntersection={setPlayerElement} />
            <NowNextCard />
          </div>
          <div className="lg:col-span-4 mt-2 lg:mt-0">
            <LiveChat />
          </div>
        </div>
      </section>

      {/* Breaking ticker */}
      <BreakingTicker />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Today's Schedule — dynamic from Firestore */}
        <ScheduleStrip />

        {/* News — dynamic from Firestore */}
        <NewsSection />

        {/* Adverts — dynamic from Firestore */}
        <AdvertBanner />

        {/* Radio */}
        <RadioStrip />

        {/* Watch Anywhere */}
        <WatchAnywhere />

        {/* Sponsors */}
        <SponsorsRow />
      </div>

      <MiniPlayer
        isVisible={showMiniPlayer}
        onScrollToMainPlayer={handleScrollToPlayer}
      />
    </main>
  );
};

export default Home;
