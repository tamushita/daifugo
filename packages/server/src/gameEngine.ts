import { v4 as uuidv4 } from 'uuid';
import {
  Card,
  GameState,
  Player,
  RuleConfig,
  Suit,
  NumericRank,
} from '../../shared/types';
import { isValidPlay, applyRuleEffects, computeSuitLock, RuleEffects } from './ruleEngine';

function formatCard(card: Card): string {
  if (card.rank === 'joker') return 'JOKER';
  const suits: Record<string, string> = { spades: '♠', hearts: '♥', diamonds: '♦', clubs: '♣' };
  const ranks: Record<string | number, string> = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
  return `${suits[card.suit] ?? ''}${ranks[card.rank] ?? String(card.rank)}`;
}

// 禁止上がり判定（state は出す前の状態）
function checkForbiddenWin(cards: Card[], state: GameState, effects: RuleEffects): boolean {
  const nonJokers = cards.filter((c) => c.rank !== 'joker');
  const hasJokerCard = cards.some((c) => c.rank === 'joker');
  const effectiveRank = nonJokers.length > 0 ? (nonJokers[0].rank as NumericRank) : null;

  if (hasJokerCard) return true;
  if (effectiveRank === 7 || effectiveRank === 8 || effectiveRank === 10 || effectiveRank === 2) return true;
  if (state.rules.nineNineCar && effectiveRank === 9 && cards.length === 2 && !hasJokerCard) return true;
  if (effectiveRank === 3 && state.isRevolution) return true; // 革命中の3
  return false;
}

// ─── Deck ──────────────────────────────────────────────────────────────────

function createDeck(): Card[] {
  const suits: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
  const ranks: NumericRank[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
  const deck: Card[] = [];
  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({ id: uuidv4(), suit, rank });
    }
  }
  deck.push({ id: uuidv4(), suit: 'joker', rank: 'joker' });
  return deck;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function dealCards(deck: Card[], count: number): Card[][] {
  const hands: Card[][] = Array.from({ length: count }, () => []);
  deck.forEach((card, i) => hands[i % count].push(card));
  return hands;
}

// ─── Turn helpers ──────────────────────────────────────────────────────────

function getActivePlayers(state: GameState): Player[] {
  const finishedIds = new Set(state.rankings.map((p) => p.id));
  return state.players.filter((p) => !finishedIds.has(p.id) && p.hand && p.hand.length > 0);
}

function getNextTurn(state: GameState, fromId: string, skip = false): string {
  const active = getActivePlayers(state);
  if (active.length === 0) return fromId;
  const idx = active.findIndex((p) => p.id === fromId);
  let next = (idx + 1) % active.length;
  if (skip) next = (next + 1) % active.length;
  return active[next].id;
}

// ─── Public API ────────────────────────────────────────────────────────────

export function createInitialGameState(
  roomPlayers: { id: string; name: string }[],
  rules: RuleConfig
): GameState {
  const deck = shuffle(createDeck());
  const hands = dealCards(deck, roomPlayers.length);

  const players: Player[] = roomPlayers.map((p, i) => ({
    id: p.id,
    name: p.name,
    hand: hands[i],
    handCount: hands[i].length,
    isConnected: true,
  }));

  // ダイヤの3を持つプレイヤーが先攻（いなければスペードの3、どちらもいなければ最初のプレイヤー）
  const starter =
    players.find((p) => p.hand!.some((c) => c.suit === 'diamonds' && c.rank === 3)) ||
    players.find((p) => p.hand!.some((c) => c.suit === 'spades' && c.rank === 3)) ||
    players[0];

  return {
    players,
    field: [],
    currentTurn: starter.id,
    isRevolution: false,
    isJackBack: false,
    currentSuit: null,
    rules,
    phase: 'playing',
    rankings: [],
    passCount: 0,
    lastPlayerId: null,
    pendingAction: null,
  };
}

export function playCards(
  state: GameState,
  playerId: string,
  cardIds: string[]
): { state: GameState; error?: string; announces?: string[] } {
  if (state.phase !== 'playing') return { state, error: 'ゲームが進行中ではありません' };
  if (state.pendingAction) return { state, error: 'カード選択を完了してください' };
  if (state.currentTurn !== playerId) return { state, error: 'あなたのターンではありません' };

  const player = state.players.find((p) => p.id === playerId);
  if (!player?.hand) return { state, error: 'プレイヤーが見つかりません' };

  const idSet = new Set(cardIds);
  const cards = player.hand.filter((c) => idSet.has(c.id));
  if (cards.length !== cardIds.length) return { state, error: '手札にないカードです' };

  const validation = isValidPlay(state.field, cards, state);
  if (!validation.valid) return { state, error: validation.reason };

  // 手札から除去
  const newHand = player.hand.filter((c) => !idSet.has(c.id));

  // ── スート縛り判定 ──────────────────────────────────────────────────────
  // 出したカードが全て同じスートの場合に縛り発動。空の場（先行出し）では発動しない。
  let newSuitLock: string | null = null;
  if (state.field.length > 0) {
    newSuitLock = computeSuitLock(cards);
  }

  let newState: GameState = {
    ...state,
    players: state.players.map((p) =>
      p.id !== playerId ? p : { ...p, hand: newHand, handCount: newHand.length }
    ),
    field: cards,
    lastPlayerId: playerId,
    passCount: 0,
    currentSuit: newSuitLock,
  };

  const effects = applyRuleEffects(cards, state);

  // 革命
  if (effects.revolutionTriggered) {
    newState.isRevolution = !newState.isRevolution;
  }
  // Jバック（トグル）
  if (effects.toggleJackBack) {
    newState.isJackBack = !newState.isJackBack;
  }

  // ── スペ3でジョーカー場流し判定 ──────────────────────────────────────
  const spade3OnJoker =
    state.rules.spade3ClearsOnJoker &&
    state.field.length === 1 &&
    state.field[0].rank === 'joker' &&
    cards.length === 1 &&
    cards[0].rank === 3 &&
    cards[0].suit === 'spades';

  // ── アナウンス生成 ────────────────────────────────────────────────────
  const announces: string[] = [];
  const nonJokers = cards.filter((c) => c.rank !== 'joker');
  const effectiveRank = nonJokers.length > 0 ? (nonJokers[0].rank as NumericRank) : null;
  const suitNames: Record<string, string> = {
    spades: 'スペード', hearts: 'ハート', diamonds: 'ダイヤ', clubs: 'クラブ',
  };

  if (spade3OnJoker) {
    announces.push('スペ3！ジョーカーを流しました');
  }
  if (newSuitLock && newSuitLock !== state.currentSuit) {
    announces.push(`${suitNames[newSuitLock] ?? ''}縛り！`);
  }
  if (effects.skipNext) {
    const skippedId = getNextTurn(newState, playerId, false);
    const skippedName = newState.players.find((p) => p.id === skippedId)?.name ?? '次のプレイヤー';
    announces.push(`5飛ばし！${skippedName}がスキップされました`);
  }
  if (effects.clearField && effectiveRank === 8) {
    announces.push('8切り！場が流れました');
  }
  if (effects.clearField && effectiveRank === 9 && cards.length === 2 && cards.every((c) => c.rank !== 'joker')) {
    announces.push('9・9車！場が流れました');
  }
  if (effects.toggleJackBack) {
    announces.push(newState.isJackBack ? 'Jバック！強弱が逆転しました' : 'Jバック解除！');
  }
  if (effects.revolutionTriggered) {
    announces.push(newState.isRevolution ? '革命！強弱が逆転しました' : '革命返し！通常に戻りました');
  }
  if (effects.passCards > 0) {
    const targetId = getNextTurn(newState, playerId, false);
    const targetName = newState.players.find((p) => p.id === targetId)?.name ?? '次のプレイヤー';
    announces.push(`7渡し！${targetName}に${effects.passCards}枚渡します`);
  }

  // 上がり判定
  if (newHand.length === 0) {
    const isForb = state.rules.forbiddenWin && checkForbiddenWin(cards, state, effects);
    if (isForb) {
      announces.push(`禁止上がり！${player.name}は最下位になりました`);
    }
    newState = handleFinished(newState, playerId, isForb);
    if (newState.phase === 'finished') return { state: newState, announces };
  }

  // 場流し（8切り・革命・9-9車・スペ3でジョーカー）
  if (effects.clearField || spade3OnJoker) {
    newState.field = [];
    newState.currentSuit = null;
    newState.isJackBack = false;   // 場が流れたら Jバックをリセット（バグ4対応）
    newState.lastPlayerId = null;
    newState.passCount = 0;
    // 10捨てと革命が同時発動した場合（例: 10を4枚出す）
    if (effects.discardCount > 0 && newHand.length > 0) {
      const count = Math.min(effects.discardCount, newHand.length);
      newState.pendingAction = { type: 'tenDiscard', playerId, count };
      return { state: newState, announces };
    }
    // 上がっていなければ同プレイヤーが先攻
    if (newHand.length > 0) {
      newState.currentTurn = playerId;
    } else {
      newState.currentTurn = getNextTurn(newState, playerId);
    }
    return { state: newState, announces };
  }

  // 7渡し (場は流れないがカード選択待ち)
  if (effects.passCards > 0) {
    newState.pendingAction = { type: 'sevenPass', playerId, count: effects.passCards };
    return { state: newState, announces };
  }

  // 10捨て
  if (effects.discardCount > 0 && newHand.length > 0) {
    const count = Math.min(effects.discardCount, newHand.length);
    newState.pendingAction = { type: 'tenDiscard', playerId, count };
    return { state: newState, announces };
  }

  // 通常ターン進行
  newState.currentTurn = getNextTurn(newState, playerId, effects.skipNext);
  return { state: newState, announces };
}

export function passPlay(
  state: GameState,
  playerId: string
): { state: GameState; error?: string; skippedId?: string } {
  if (state.phase !== 'playing') return { state, error: 'ゲームが進行中ではありません' };
  if (state.pendingAction) return { state, error: 'カード選択を完了してください' };
  if (state.currentTurn !== playerId) return { state, error: 'あなたのターンではありません' };
  if (state.field.length === 0) return { state, error: '場が空の時はパスできません' };

  const active = getActivePlayers(state);
  const newPassCount = state.passCount + 1;

  let newState: GameState = { ...state, passCount: newPassCount };
  newState.currentTurn = getNextTurn(newState, playerId);

  // 全員パス → 場を流す
  if (newPassCount >= active.length - 1) {
    newState.field = [];
    newState.currentSuit = null;
    newState.isJackBack = false;   // 場が流れたら Jバックをリセット（バグ4対応）
    newState.passCount = 0;
    // 最後に出したプレイヤーが先攻（もし上がっていなければ）
    const lastStillActive = active.some((p) => p.id === state.lastPlayerId);
    if (lastStillActive && state.lastPlayerId) {
      newState.currentTurn = state.lastPlayerId;
    } else {
      newState.currentTurn = getNextTurn(newState, playerId);
    }
    newState.lastPlayerId = null;
  }

  return { state: newState };
}

export function selectCards(
  state: GameState,
  playerId: string,
  cardIds: string[],
  action: 'pass' | 'discard'
): { state: GameState; error?: string; announces?: string[] } {
  if (!state.pendingAction || state.pendingAction.playerId !== playerId) {
    return { state, error: '選択が必要な状態ではありません' };
  }

  const { count, type } = state.pendingAction;

  // 10捨ての場合は手持ちより少なくてもOK（全捨て）
  const player = state.players.find((p) => p.id === playerId)!;
  const maxCount = type === 'tenDiscard' ? Math.min(count, player.hand?.length ?? 0) : count;

  if (cardIds.length !== maxCount) {
    return { state, error: `${maxCount}枚選択してください` };
  }

  const idSet = new Set(cardIds);
  const selectedCards = player.hand!.filter((c) => idSet.has(c.id));
  if (selectedCards.length !== cardIds.length) return { state, error: '手札にないカードです' };

  let newState = { ...state, pendingAction: null };
  const announces: string[] = [];

  if (action === 'discard') {
    newState.players = newState.players.map((p) => {
      if (p.id !== playerId) return p;
      const newHand = p.hand!.filter((c) => !idSet.has(c.id));
      return { ...p, hand: newHand, handCount: newHand.length };
    });
    // 10捨てアナウンス: 捨てたカードを全員に公開
    const cardNames = selectedCards.map(formatCard).join('と');
    announces.push(`${player.name}が${cardNames}を捨てました`);
  } else {
    // pass: 次のプレイヤーに渡す
    const nextId = getNextTurn(state, playerId);
    newState.players = newState.players.map((p) => {
      if (p.id === playerId) {
        const newHand = p.hand!.filter((c) => !idSet.has(c.id));
        return { ...p, hand: newHand, handCount: newHand.length };
      }
      if (p.id === nextId) {
        const newHand = [...(p.hand || []), ...selectedCards];
        return { ...p, hand: newHand, handCount: newHand.length };
      }
      return p;
    });
  }

  newState.currentTurn = getNextTurn(newState, playerId);
  return { state: newState, announces: announces.length > 0 ? announces : undefined };
}

function handleFinished(state: GameState, playerId: string, isForbiddenWin = false): GameState {
  const player = state.players.find((p) => p.id === playerId)!;
  const newRankings = [
    ...state.rankings,
    { ...player, finalRank: state.rankings.length + 1, ...(isForbiddenWin && { forbiddenWin: true }) },
  ];
  let newState = { ...state, rankings: newRankings };

  const stillActive = getActivePlayers(newState);
  if (stillActive.length <= 1) {
    if (stillActive.length === 1) {
      newState.rankings = [
        ...newState.rankings,
        { ...stillActive[0], finalRank: newState.rankings.length + 1 },
      ];
    }
    // 禁止上がり者を最下位に並べ替え
    const normal = newState.rankings.filter((p) => !p.forbiddenWin);
    const forbidden = newState.rankings.filter((p) => p.forbiddenWin);
    newState.rankings = [
      ...normal.map((p, i) => ({ ...p, finalRank: i + 1 })),
      ...forbidden.map((p, i) => ({ ...p, finalRank: normal.length + i + 1 })),
    ];
    newState.phase = 'finished';
  }
  return newState;
}

export function disconnectPlayer(state: GameState, playerId: string): GameState {
  // pendingActionが切断プレイヤーのものなら強制選択
  if (state.pendingAction?.playerId === playerId) {
    const player = state.players.find((p) => p.id === playerId);
    if (player?.hand) {
      const count = Math.min(state.pendingAction.count, player.hand.length);
      const randomCards = shuffle([...player.hand]).slice(0, count).map((c) => c.id);
      const result = selectCards(
        state,
        playerId,
        randomCards,
        state.pendingAction.type === 'sevenPass' ? 'pass' : 'discard'
      );
      state = result.state;
    }
  }
  return {
    ...state,
    players: state.players.map((p) =>
      p.id !== playerId ? p : { ...p, isConnected: false }
    ),
  };
}

/**
 * ゲーム中にプレイヤーが退出した場合の処理。
 * 手札を空にしてアクティブローテーションから除外し、
 * 残りアクティブプレイヤー数を返す。
 */
export function removePlayerFromGame(
  state: GameState,
  playerId: string
): { state: GameState; activeCount: number } {
  // pendingAction が退出プレイヤーのものならクリア
  let s: GameState = state.pendingAction?.playerId === playerId
    ? { ...state, pendingAction: null }
    : { ...state };

  // 手札を空にする（getActivePlayers のフィルタから外れる）
  s = {
    ...s,
    players: s.players.map((p) =>
      p.id !== playerId ? p : { ...p, hand: [], handCount: 0, isConnected: false }
    ),
  };

  // このプレイヤーが最後に出した場合は場を流す
  if (s.lastPlayerId === playerId) {
    s = { ...s, field: [], currentSuit: null, lastPlayerId: null, passCount: 0 };
  }

  // このプレイヤーのターンだった場合は次へ
  if (s.currentTurn === playerId) {
    const active = getActivePlayers(s);
    s = { ...s, currentTurn: active.length > 0 ? active[0].id : playerId };
  }

  const activeCount = getActivePlayers(s).length;
  return { state: s, activeCount };
}

export function sanitizeGameState(state: GameState, forPlayerId: string): GameState {
  return {
    ...state,
    players: state.players.map((p) =>
      p.id === forPlayerId ? p : { ...p, hand: undefined }
    ),
  };
}
