import React, { useCallback, useEffect, useState } from 'react';
import {
  AppSettings,
  PlayMode,
  RatingsMap,
  SavedGame,
  TimeControl,
  VariantType,
  ViewId,
} from './types/chess';
import {
  computeEloDelta,
  DEFAULT_RATINGS,
  loadRatings,
  loadSavedGames,
  loadSettings,
  loadSolvedPuzzles,
  saveRatings,
  saveSavedGames,
  saveSettings,
  saveSolvedPuzzles,
} from './utils/storage';
import { audioManager } from './utils/audio';
import {
  IconAnalyze,
  IconBook,
  IconClock,
  IconHome,
  IconKnight,
  IconMusic,
  IconMusicOff,
  IconPawn,
  IconPuzzle,
  IconSettings,
} from './components/Icons';
import { HomeView } from './views/HomeView';
import { PlayView } from './views/PlayView';
import { PuzzlesView } from './views/PuzzlesView';
import { LearnView } from './views/LearnView';
import { ClockView } from './views/ClockView';
import { AnalysisView } from './views/AnalysisView';
import { SettingsView } from './views/SettingsView';

const SIDEBAR_ITEMS: { id: ViewId; label: string; icon: React.FC<{ size?: number; className?: string }> }[] = [
  { id: 'home', label: 'Menu Utama', icon: IconHome },
  { id: 'play', label: 'Main Catur', icon: IconKnight },
  { id: 'puzzles', label: 'Puzzle', icon: IconPuzzle },
  { id: 'learn', label: 'Belajar', icon: IconBook },
  { id: 'clock', label: 'Jam Catur', icon: IconClock },
  { id: 'analysis', label: 'Analisis', icon: IconAnalyze },
  { id: 'settings', label: 'Pengaturan', icon: IconSettings },
];

const BOTTOM_ITEMS: { id: ViewId; label: string; icon: React.FC<{ size?: number; className?: string }> }[] = [
  { id: 'home', label: 'Menu', icon: IconHome },
  { id: 'play', label: 'Main', icon: IconKnight },
  { id: 'puzzles', label: 'Puzzle', icon: IconPuzzle },
  { id: 'learn', label: 'Belajar', icon: IconBook },
  { id: 'clock', label: 'Jam', icon: IconClock },
];

export const App: React.FC = () => {
  const [view, setView] = useState<ViewId>('home');
  const [playMode, setPlayMode] = useState<PlayMode>('multiplayer');
  const [playVariant, setPlayVariant] = useState<VariantType>('standard');

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [ratings, setRatings] = useState<RatingsMap>(() => loadRatings());
  const [savedGames, setSavedGames] = useState<SavedGame[]>(() => loadSavedGames());
  const [solvedIds, setSolvedIds] = useState<string[]>(() => loadSolvedPuzzles());
  const [menuMusicPlaying, setMenuMusicPlaying] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Menu-only backsound lifecycle: strictly plays only when view === 'home'
  useEffect(() => {
    if (view !== 'home' || !settings.menuMusicEnabled) {
      audioManager.stopMenuMusic();
      setMenuMusicPlaying(false);
      return;
    }

    const startOnGesture = () => {
      if (view === 'home' && settings.menuMusicEnabled) {
        audioManager.startMenuMusic();
        setMenuMusicPlaying(true);
      }
      window.removeEventListener('pointerdown', startOnGesture);
    };

    window.addEventListener('pointerdown', startOnGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', startOnGesture);
    };
  }, [view, settings.menuMusicEnabled]);

  const toggleMenuMusic = () => {
    audioManager.unlock();
    if (menuMusicPlaying) {
      audioManager.stopMenuMusic();
      setMenuMusicPlaying(false);
      updateSettings({ menuMusicEnabled: false });
    } else {
      updateSettings({ menuMusicEnabled: true });
      if (view === 'home') {
        audioManager.startMenuMusic();
        setMenuMusicPlaying(true);
      }
    }
  };

  const navigate = (next: ViewId) => {
    audioManager.playSfx('click', settings.sfxEnabled);
    if (next !== 'home') {
      audioManager.stopMenuMusic();
      setMenuMusicPlaying(false);
    }
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const quickPlay = (mode: PlayMode, variant: VariantType = 'standard') => {
    setPlayMode(mode);
    setPlayVariant(variant);
    navigate('play');
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const handleGameComplete = (
    category: TimeControl['category'],
    rated: boolean,
    opponentRating: number,
    score: 0 | 0.5 | 1
  ): number => {
    let delta = 0;
    setRatings((prev) => {
      const next = { ...prev };
      if (score === 1) next.wins += 1;
      else if (score === 0) next.losses += 1;
      else next.draws += 1;
      if (rated) {
        delta = computeEloDelta(prev[category], opponentRating, score);
        next[category] = Math.max(100, prev[category] + delta);
      }
      saveRatings(next);
      return next;
    });
    return delta;
  };

  const handlePuzzleResult = (puzzleId: string, correct: boolean, puzzleRating: number) => {
    const delta = computeEloDelta(ratings.puzzle, puzzleRating, correct ? 1 : 0, 18);
    setRatings((prev) => {
      const next = {
        ...prev,
        puzzle: Math.max(200, prev.puzzle + delta),
        puzzleStreak: correct ? prev.puzzleStreak + 1 : 0,
      };
      saveRatings(next);
      return next;
    });
    if (correct && !solvedIds.includes(puzzleId)) {
      const nextSolved = [...solvedIds, puzzleId];
      setSolvedIds(nextSolved);
      saveSolvedPuzzles(nextSolved);
    }
  };

  const handleSaveGame = (sg: SavedGame) => {
    setSavedGames((prev) => {
      const next = [sg, ...prev];
      saveSavedGames(next);
      return next;
    });
  };

  const handleDeleteSaved = (id: string) => {
    setSavedGames((prev) => {
      const next = prev.filter((g) => g.id !== id);
      saveSavedGames(next);
      return next;
    });
    notify('Partai dihapus.');
  };

  const handleResetStats = () => {
    setRatings(DEFAULT_RATINGS);
    saveRatings(DEFAULT_RATINGS);
    setSolvedIds([]);
    saveSolvedPuzzles([]);
    notify('Rating lokal dikembalikan ke awal.');
  };

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="sidebar" aria-label="Navigasi utama">
        <button type="button" className="brand-btn" onClick={() => navigate('home')}>
          <span className="brand-mark" aria-hidden="true">
            <IconPawn size={22} />
          </span>
          <span>
            <span className="brand-title">CaturKita</span>
            <span className="brand-sub">Main &amp; Latihan</span>
          </span>
        </button>

        <nav className="sidebar-nav">
          {SIDEBAR_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className="nav-item"
              aria-current={view === id ? 'page' : undefined}
              onClick={() => navigate(id)}
            >
              <Icon size={20} className="nav-icon" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="rating-pill tabular">
            <span>Rapid</span>
            <strong>{ratings.rapid}</strong>
          </div>
          <div className="rating-pill tabular">
            <span>Puzzle</span>
            <strong>{ratings.puzzle}</strong>
          </div>
          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%', fontSize: '0.84rem' }}
            onClick={toggleMenuMusic}
          >
            {menuMusicPlaying ? <IconMusic size={16} /> : <IconMusicOff size={16} />}
            {menuMusicPlaying ? 'Musik Menu: On' : 'Musik Menu: Off'}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {/* Mobile Header */}
        <header className="mobile-header">
          <button
            type="button"
            style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'transparent', border: 0, padding: 0 }}
            onClick={() => navigate('home')}
          >
            <span className="brand-mark" style={{ width: 30, height: 30 }} aria-hidden="true">
              <IconPawn size={18} />
            </span>
            <span className="brand-title" style={{ fontSize: '1.08rem' }}>CaturKita</span>
          </button>

          <div className="mobile-header-actions">
            {view === 'home' && (
              <button
                type="button"
                className={`icon-btn ${menuMusicPlaying ? 'active' : ''}`}
                aria-label={menuMusicPlaying ? 'Matikan musik menu' : 'Putar musik menu'}
                onClick={toggleMenuMusic}
              >
                {menuMusicPlaying ? <IconMusic size={18} /> : <IconMusicOff size={18} />}
              </button>
            )}
            <button
              type="button"
              className={`icon-btn ${view === 'analysis' ? 'active' : ''}`}
              aria-label="Analisis dan PGN"
              onClick={() => navigate('analysis')}
            >
              <IconAnalyze size={18} />
            </button>
            <button
              type="button"
              className={`icon-btn ${view === 'settings' ? 'active' : ''}`}
              aria-label="Pengaturan tampilan dan audio"
              onClick={() => navigate('settings')}
            >
              <IconSettings size={18} />
            </button>
          </div>
        </header>

        <main className="main-content">
          {view === 'home' && (
            <HomeView
              ratings={ratings}
              settings={settings}
              savedCount={savedGames.length}
              menuMusicPlaying={menuMusicPlaying}
              onToggleMenuMusic={toggleMenuMusic}
              onNavigate={navigate}
              onQuickPlay={quickPlay}
            />
          )}

          {view === 'play' && (
            <PlayView
              initialMode={playMode}
              initialVariant={playVariant}
              settings={settings}
              ratings={ratings}
              onGameComplete={handleGameComplete}
              onSaveGame={handleSaveGame}
              onNotify={notify}
            />
          )}

          {view === 'puzzles' && (
            <PuzzlesView
              settings={settings}
              ratings={ratings}
              solvedIds={solvedIds}
              onPuzzleResult={handlePuzzleResult}
            />
          )}

          {view === 'learn' && <LearnView settings={settings} />}

          {view === 'clock' && <ClockView sfxEnabled={settings.sfxEnabled} />}

          {view === 'analysis' && (
            <AnalysisView
              settings={settings}
              savedGames={savedGames}
              onDeleteSaved={handleDeleteSaved}
              onNotify={notify}
            />
          )}

          {view === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdate={updateSettings}
              onResetStats={handleResetStats}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="bottom-nav" aria-label="Navigasi bawah">
        {BOTTOM_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className="bottom-nav-btn"
            aria-current={view === id ? 'page' : undefined}
            onClick={() => navigate(id)}
          >
            <Icon size={20} className="nav-icon" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
