export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs' | 'joker';
export type NumericRank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;
export type Rank = NumericRank | 'joker';

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export interface Player {
  id: string;
  name: string;
  handCount: number;
  hand?: Card[];
  isConnected: boolean;
  finalRank?: number; // 1=大富豪, etc.
  forbiddenWin?: boolean; // 禁止上がりで最下位になったか
}

export interface RuleConfig {
  // 常時オン（変更不可）
  revolution: true;
  suitLock: true;
  joker: true;
  // ホスト選択可能
  eightCut: boolean;
  fiveSkip: boolean;
  sevenPass: boolean;
  nineNineCar: boolean;
  jackBack: boolean;
  tenDiscard: boolean;
  forbiddenWin: boolean;        // 禁止上がり
  spade3ClearsOnJoker: boolean; // スペ3でジョーカー場流し
}

export const DEFAULT_RULES: RuleConfig = {
  revolution: true,
  suitLock: true,
  joker: true,
  eightCut: true,
  fiveSkip: false,
  sevenPass: false,
  nineNineCar: false,
  jackBack: false,
  tenDiscard: false,
  forbiddenWin: false,
  spade3ClearsOnJoker: false,
};

export interface PendingAction {
  type: 'sevenPass' | 'tenDiscard';
  playerId: string;
  count: number;
}

export interface GameState {
  players: Player[];
  field: Card[];
  currentTurn: string;
  isRevolution: boolean;
  isJackBack: boolean;
  currentSuit: string | null;
  rules: RuleConfig;
  phase: 'waiting' | 'playing' | 'finished';
  rankings: Player[];
  passCount: number;
  lastPlayerId: string | null;
  pendingAction: PendingAction | null;
}

export interface RoomState {
  id: string;
  hostId: string;
  players: { id: string; name: string; isConnected: boolean }[];
  rules: RuleConfig;
  phase: 'waiting' | 'playing' | 'finished';
}

export const RANK_LABELS: Record<string, string> = {
  '1': 'A',
  '11': 'J',
  '12': 'Q',
  '13': 'K',
  'joker': 'JOKER',
};

export const SUIT_SYMBOLS: Record<Suit, string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  joker: '★',
};

export const RANK_NAMES: Record<string, string> = {
  '1': 'エース',
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
  '6': '6',
  '7': '7',
  '8': '8',
  '9': '9',
  '10': '10',
  '11': 'ジャック',
  '12': 'クイーン',
  '13': 'キング',
  'joker': 'ジョーカー',
};
