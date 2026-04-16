import { Card, GameState, Rank, NumericRank } from '../../shared/types';

// 強さ順（通常）: 3が最弱、2が最強（ジョーカー除く）
const NORMAL_ORDER: NumericRank[] = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 1, 2];

export function isReversionActive(state: GameState): boolean {
  // 革命 XOR Jバック = 強弱逆転
  return state.isRevolution !== state.isJackBack;
}

function getCardStrength(rank: Rank, reversed: boolean): number {
  if (rank === 'joker') return 100; // 常に最強
  const idx = NORMAL_ORDER.indexOf(rank as NumericRank);
  if (idx === -1) return 0;
  return reversed ? NORMAL_ORDER.length - idx : idx + 1;
}

function getNonJokers(cards: Card[]): Card[] {
  return cards.filter((c) => c.rank !== 'joker');
}

function hasJoker(cards: Card[]): boolean {
  return cards.some((c) => c.rank === 'joker');
}

function getEffectiveRank(cards: Card[]): Rank {
  const nonJokers = getNonJokers(cards);
  if (nonJokers.length === 0) return 'joker';
  return nonJokers[0].rank;
}

export function isValidPlay(
  field: Card[],
  played: Card[],
  state: GameState
): { valid: boolean; reason?: string } {
  if (played.length === 0) {
    return { valid: false, reason: 'カードを1枚以上選択してください' };
  }

  const reversed = isReversionActive(state);
  const nonJokers = getNonJokers(played);
  const jokerCount = played.length - nonJokers.length;

  if (jokerCount > 1) {
    return { valid: false, reason: 'ジョーカーは1枚まで使用できます' };
  }

  // 非ジョーカーカードはすべて同じランクでなければならない
  if (nonJokers.length > 1) {
    const rank = nonJokers[0].rank;
    if (!nonJokers.every((c) => c.rank === rank)) {
      return { valid: false, reason: '同じランクのカードのみ出せます' };
    }
  }

  // 場が空の場合は何でも出せる（ジョーカー単体も可）
  if (field.length === 0) {
    return { valid: true };
  }

  // 場の枚数と一致しなければならない
  if (played.length !== field.length) {
    return { valid: false, reason: `${field.length}枚出してください` };
  }

  // ジョーカー単体が場にある場合、スペード3で返せる
  const fieldIsJokerSolo = field.length === 1 && field[0].rank === 'joker';
  if (
    fieldIsJokerSolo &&
    played.length === 1 &&
    nonJokers[0]?.rank === 3 &&
    nonJokers[0]?.suit === 'spades'
  ) {
    return { valid: true };
  }

  // 強さの比較
  const playedStrength = getCardStrength(getEffectiveRank(played), reversed);
  const fieldStrength = getCardStrength(getEffectiveRank(field), reversed);

  if (playedStrength <= fieldStrength) {
    return { valid: false, reason: '場より強いカードを出してください' };
  }

  // スート縛りのチェック
  if (state.currentSuit && !hasJoker(played)) {
    const leadSuit = nonJokers[0]?.suit;
    if (leadSuit !== state.currentSuit) {
      const suitName =
        state.currentSuit === 'spades'
          ? 'スペード'
          : state.currentSuit === 'hearts'
          ? 'ハート'
          : state.currentSuit === 'diamonds'
          ? 'ダイヤ'
          : 'クラブ';
      return { valid: false, reason: `${suitName}縛り中です` };
    }
  }

  return { valid: true };
}

export interface RuleEffects {
  clearField: boolean;
  skipNext: boolean;
  passCards: number;
  toggleJackBack: boolean;
  discardCount: number;
  revolutionTriggered: boolean;
}

export function applyRuleEffects(played: Card[], state: GameState): RuleEffects {
  const effects: RuleEffects = {
    clearField: false,
    skipNext: false,
    passCards: 0,
    toggleJackBack: false,
    discardCount: 0,
    revolutionTriggered: false,
  };

  const nonJokers = getNonJokers(played);
  if (nonJokers.length === 0) return effects; // ジョーカー単体

  const rank = nonJokers[0].rank as NumericRank;
  const count = played.length;

  // 革命: 4枚以上同ランク（ジョーカーなし）
  if (count >= 4 && jokerCount(played) === 0) {
    effects.revolutionTriggered = true;
    effects.clearField = true;
  }

  // 8切り
  if (state.rules.eightCut && rank === 8) {
    effects.clearField = true;
  }

  // 5飛ばし
  if (state.rules.fiveSkip && rank === 5) {
    effects.skipNext = true;
  }

  // 7渡し
  if (state.rules.sevenPass && rank === 7) {
    effects.passCards = count;
  }

  // 9・9車: 9をちょうど2枚
  if (state.rules.nineNineCar && rank === 9 && count === 2 && jokerCount(played) === 0) {
    effects.clearField = true;
  }

  // Jバック
  if (state.rules.jackBack && rank === 11) {
    effects.toggleJackBack = true;
  }

  // 10捨て
  if (state.rules.tenDiscard && rank === 10) {
    effects.discardCount = count;
  }

  return effects;
}

function jokerCount(cards: Card[]): number {
  return cards.filter((c) => c.rank === 'joker').length;
}

export function computeSuitLock(played: Card[]): string | null {
  const nonJokers = getNonJokers(played);
  if (nonJokers.length === 0) return null;
  const suit = nonJokers[0].suit;
  if (nonJokers.every((c) => c.suit === suit)) return suit;
  return null;
}
