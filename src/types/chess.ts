export type ViewId =
  | 'home'
  | 'play'
  | 'puzzles'
  | 'learn'
  | 'clock'
  | 'analysis'
  | 'settings';

export type PlayMode =
  | 'multiplayer'
  | 'bot'
  | 'local'
  | 'variant';

export type VariantType =
  | 'standard'
  | 'crazyhouse'
  | 'duck'
  | 'fog'
  | 'odds'
  | 'fourplayer';

export type TimeCategory = 'bullet' | 'blitz' | 'rapid' | 'daily';

export type BoardThemeId = 'green' | 'wood' | 'slate' | 'ocean';
export type PieceSetId = 'neo' | 'classic' | 'minimal';

export interface TimeControl {
  id: string;
  label: string;
  category: TimeCategory;
  initialSec: number;
  incrementSec: number;
  delaySec?: number;
  desc: string;
}

export interface BotProfile {
  id: string;
  name: string;
  title: string;
  rating: number;
  style: string;
  depth: number;
  randomness: number;
  artKey: 'aria' | 'bima' | 'cakra' | 'darma' | 'elena';
  comments: {
    start: string[];
    goodMove: string[];
    capture: string[];
    check: string[];
    win: string[];
    lose: string[];
  };
}

export interface PuzzleItem {
  id: string;
  title: string;
  theme: 'Skakmat' | 'Fork' | 'Pin' | 'Pertahanan';
  rating: number;
  fen: string;
  turn: 'w' | 'b';
  solutionUci: string[]; // e.g. ['d8h4', 'g2g3', ...]
  hint: string;
  explanation: string;
}

export interface LessonStep {
  title: string;
  instruction: string;
  fen: string;
  expectedUci?: string;
  tip: string;
}

export interface LessonModule {
  id: string;
  title: string;
  level: string;
  summary: string;
  steps: LessonStep[];
}

export interface OpeningLine {
  id: string;
  name: string;
  eco: string;
  moves: string[]; // SAN moves
  description: string;
  keyIdea: string;
}

export interface SavedGame {
  id: string;
  date: string;
  mode: string;
  white: string;
  black: string;
  result: string;
  pgn: string;
  fen: string;
  movesCount: number;
}

export interface AppSettings {
  boardTheme: BoardThemeId;
  pieceSet: PieceSetId;
  is3D: boolean;
  sfxEnabled: boolean;
  menuMusicEnabled: boolean;
  showCoords: boolean;
  showLegalMoves: boolean;
  showEvalBar: boolean;
  autoFlipLocal: boolean;
}

export interface RatingsMap {
  bullet: number;
  blitz: number;
  rapid: number;
  daily: number;
  puzzle: number;
  wins: number;
  losses: number;
  draws: number;
  puzzleStreak: number;
}
