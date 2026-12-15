import React, { useEffect } from 'react';
import { OfflineBanner } from './components/OfflineBanner';
import { DailyChallengeScreen } from './screens/DailyChallengeScreen';
import { GameplayScreen } from './screens/GameplayScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LevelSelectScreen } from './screens/LevelSelectScreen';
import {
  AdPlaceholderModal,
  OutcomeModal,
  PauseModal,
  SettingsModal,
  TrophiesModal,
} from './screens/Modals';
import { GameProvider, useGame } from './store/gameStore';

const AppRouter: React.FC = () => {
  const { screen, startClassicGame, showSettings, showTrophies, adModalInfo } = useGame();

  // Title-to-Start handshake: Enter or Space on Home screen starts Classic
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'home' || showSettings || showTrophies || adModalInfo) return;
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT') return;
        e.preventDefault();
        startClassicGame(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adModalInfo, screen, showSettings, showTrophies, startClassicGame]);

  return (
    <>
      {screen === 'home' && <HomeScreen />}
      {screen === 'map' && <LevelSelectScreen />}
      {screen === 'play' && <GameplayScreen />}
      {screen === 'daily' && <DailyChallengeScreen />}

      <PauseModal />
      <OutcomeModal />
      <SettingsModal />
      <TrophiesModal />
      <AdPlaceholderModal />
      <OfflineBanner />
    </>
  );
};

export default function App() {
  return (
    <GameProvider>
      <AppRouter />
    </GameProvider>
  );
}
