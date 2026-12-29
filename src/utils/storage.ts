import { AppSettings, RatingsMap, SavedGame } from '../types/chess';

const KEYS = {
  settings: 'caturkita_settings_v1',
  ratings: 'caturkita_ratings_v1',
  savedGames: 'caturkita_saved_games_v1',
  solvedPuzzles: 'caturkita_solved_puzzles_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  boardTheme: 'green',
  pieceSet: 'neo',
  is3D: false,
  sfxEnabled: true,
  menuMusicEnabled: true,
  showCoords: true,
  showLegalMoves: true,
  showEvalBar: true,
  autoFlipLocal: false,
};

export const DEFAULT_RATINGS: RatingsMap = {
  bullet: 800,
  blitz: 900,
  rapid: 1000,
  daily: 1000,
  puzzle: 950,
  wins: 0,
  losses: 0,
  draws: 0,
  puzzleStreak: 0,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: AppSettings): void {
  try {
    localStorage.setItem(KEYS.settings, JSON.stringify(s));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadRatings(): RatingsMap {
  try {
    const raw = localStorage.getItem(KEYS.ratings);
    if (!raw) return DEFAULT_RATINGS;
    return { ...DEFAULT_RATINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_RATINGS;
  }
}

export function saveRatings(r: RatingsMap): void {
  try {
    localStorage.setItem(KEYS.ratings, JSON.stringify(r));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadSavedGames(): SavedGame[] {
  try {
    const raw = localStorage.getItem(KEYS.savedGames);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSavedGames(games: SavedGame[]): void {
  try {
    localStorage.setItem(KEYS.savedGames, JSON.stringify(games.slice(0, 30)));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadSolvedPuzzles(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.solvedPuzzles);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSolvedPuzzles(ids: string[]): void {
  try {
    localStorage.setItem(KEYS.solvedPuzzles, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

export function computeEloDelta(player: number, opponent: number, score: 0 | 0.5 | 1, k = 24): number {
  const expected = 1 / (1 + Math.pow(10, (opponent - player) / 400));
  return Math.round(k * (score - expected));
}
