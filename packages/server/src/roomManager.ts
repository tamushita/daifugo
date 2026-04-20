import { v4 as uuidv4 } from 'uuid';
import { RuleConfig, DEFAULT_RULES, GameState, RoomState } from '../../shared/types';
import {
  createInitialGameState,
  playCards,
  passPlay,
  selectCards,
  removePlayerFromGame,
} from './gameEngine';

interface Room {
  id: string;
  hostId: string;
  players: { id: string; name: string; isConnected: boolean }[];
  rules: RuleConfig;
  phase: 'waiting' | 'playing' | 'finished';
  gameState?: GameState;
}

export class RoomManager {
  private rooms = new Map<string, Room>();
  private playerRooms = new Map<string, string>(); // playerId → roomId

  private toRoomState(room: Room): RoomState {
    return {
      id: room.id,
      hostId: room.hostId,
      players: room.players,
      rules: room.rules,
      phase: room.phase,
    };
  }

  // ─── ルーム作成 ──────────────────────────────────────────────────────────

  createRoom(
    playerId: string,
    playerName: string
  ): { room?: RoomState; error?: string } {
    if (this.playerRooms.has(playerId)) {
      return { error: 'すでにルームに参加しています' };
    }
    const room: Room = {
      id: uuidv4().slice(0, 6).toUpperCase(),
      hostId: playerId,
      players: [{ id: playerId, name: playerName, isConnected: true }],
      rules: { ...DEFAULT_RULES },
      phase: 'waiting',
    };
    this.rooms.set(room.id, room);
    this.playerRooms.set(playerId, room.id);
    return { room: this.toRoomState(room) };
  }

  // ─── ルーム参加 ──────────────────────────────────────────────────────────

  joinRoom(
    roomId: string,
    playerId: string,
    playerName: string
  ): { room?: RoomState; error?: string } {
    const room = this.rooms.get(roomId);
    if (!room) return { error: 'ルームが見つかりません' };
    if (room.phase !== 'waiting') return { error: 'ゲームがすでに開始されています' };
    if (room.players.length >= 4) return { error: 'ルームが満員です' };
    if (this.playerRooms.has(playerId)) return { error: 'すでにルームに参加しています' };

    room.players.push({ id: playerId, name: playerName, isConnected: true });
    this.playerRooms.set(playerId, roomId);
    return { room: this.toRoomState(room) };
  }

  // ─── ルール更新 ──────────────────────────────────────────────────────────

  updateRules(
    playerId: string,
    rules: Partial<Omit<RuleConfig, 'revolution' | 'suitLock' | 'joker'>>
  ): { room?: RoomState; error?: string } {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return { error: 'ルームに参加していません' };
    const room = this.rooms.get(roomId)!;
    if (room.hostId !== playerId) return { error: 'ホストのみルール変更できます' };
    room.rules = { ...room.rules, ...rules };
    return { room: this.toRoomState(room) };
  }

  // ─── ゲーム開始 ──────────────────────────────────────────────────────────

  startGame(playerId: string): {
    gameState?: GameState;
    roomId?: string;
    room?: RoomState;
    error?: string;
  } {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return { error: 'ルームに参加していません' };
    const room = this.rooms.get(roomId)!;
    if (room.hostId !== playerId) return { error: 'ホストのみゲームを開始できます' };
    if (room.players.length < 2) return { error: '2人以上必要です' };
    if (room.phase !== 'waiting') return { error: 'ゲームはすでに開始しています' };

    room.phase = 'playing';
    room.gameState = createInitialGameState(room.players, room.rules);
    return { gameState: room.gameState, roomId, room: this.toRoomState(room) };
  }

  // ─── カードを出す ─────────────────────────────────────────────────────────

  playCards(
    playerId: string,
    cardIds: string[]
  ): { state?: GameState; roomId?: string; error?: string; announces?: string[] } {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return { error: 'ルームに参加していません' };
    const room = this.rooms.get(roomId)!;
    if (!room.gameState) return { error: 'ゲームが開始していません' };

    const { state, error, announces } = playCards(room.gameState, playerId, cardIds);
    if (error) return { error };
    room.gameState = state;
    if (state.phase === 'finished') room.phase = 'finished';
    return { state, roomId, announces };
  }

  // ─── パス ─────────────────────────────────────────────────────────────────

  passPlay(playerId: string): { state?: GameState; roomId?: string; error?: string } {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return { error: 'ルームに参加していません' };
    const room = this.rooms.get(roomId)!;
    if (!room.gameState) return { error: 'ゲームが開始していません' };

    const { state, error } = passPlay(room.gameState, playerId);
    if (error) return { error };
    room.gameState = state;
    return { state, roomId };
  }

  // ─── カード選択（7渡し・10捨て）─────────────────────────────────────────

  selectCards(
    playerId: string,
    cardIds: string[],
    action: 'pass' | 'discard'
  ): { state?: GameState; roomId?: string; error?: string; announces?: string[] } {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return { error: 'ルームに参加していません' };
    const room = this.rooms.get(roomId)!;
    if (!room.gameState) return { error: 'ゲームが開始していません' };

    const { state, error, announces } = selectCards(room.gameState, playerId, cardIds, action);
    if (error) return { error };
    room.gameState = state;
    if (state.phase === 'finished') room.phase = 'finished';
    return { state, roomId, announces };
  }

  // ─── 退出（明示的退出 & disconnect 共通処理）──────────────────────────────

  /**
   * プレイヤーをルームから完全に削除する。
   * - ロビー中: プレイヤーリストから除外し、必要であればホスト移譲
   * - ゲーム中: ゲームエンジンで退出処理し、残り1人以下ならロビーへ戻す
   * @returns leaverName 退出者名（通知用）
   * @returns gameEnded  ゲームを中断してロビーに戻すべき場合 true
   */
  leaveRoom(playerId: string): {
    roomId?: string;
    room?: RoomState;
    state?: GameState;
    leaverName?: string;
    gameEnded?: boolean;
  } {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return {};
    this.playerRooms.delete(playerId);

    const room = this.rooms.get(roomId);
    if (!room) return {};

    const leaver = room.players.find((p) => p.id === playerId);
    const leaverName = leaver?.name ?? '不明';

    // ── ゲーム中の退出 ──
    if (room.phase === 'playing' && room.gameState) {
      const { state: newGameState, activeCount } = removePlayerFromGame(
        room.gameState,
        playerId
      );
      room.gameState = newGameState;

      // 退出者をプレイヤーリストから除く
      room.players = room.players.filter((p) => p.id !== playerId);

      if (activeCount <= 1) {
        // 残り1人以下 → ゲーム終了・ロビーへ戻す
        room.phase = 'waiting';
        delete room.gameState;
        // ホストが抜けていたら移譲
        if (room.hostId === playerId && room.players.length > 0) {
          room.hostId = room.players[0].id;
        }
        if (room.players.length === 0) {
          this.rooms.delete(roomId);
          return { roomId, leaverName, gameEnded: true };
        }
        return { roomId, room: this.toRoomState(room), leaverName, gameEnded: true };
      }

      // 残り2人以上 → ゲーム継続
      return { roomId, room: this.toRoomState(room), state: newGameState, leaverName, gameEnded: false };
    }

    // ── ロビー中の退出 ──
    room.players = room.players.filter((p) => p.id !== playerId);

    if (room.players.length === 0) {
      this.rooms.delete(roomId);
      return { roomId, leaverName };
    }

    if (room.hostId === playerId) {
      room.hostId = room.players[0].id;
    }

    return { roomId, room: this.toRoomState(room), leaverName };
  }

  // ─── もう一度プレイ（同じルームでゲームをリセット）──────────────────────

  resetGame(playerId: string): { room?: RoomState; error?: string } {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return { error: 'ルームに参加していません' };
    const room = this.rooms.get(roomId)!;
    if (room.phase !== 'finished') return { error: 'ゲームがまだ終了していません' };
    room.phase = 'waiting';
    delete room.gameState;
    return { room: this.toRoomState(room) };
  }

  // ─── 切断ハンドラ（leaveRoom に委譲）────────────────────────────────────

  handleDisconnect(playerId: string) {
    return this.leaveRoom(playerId);
  }

  // ─── ユーティリティ ───────────────────────────────────────────────────────

  getRoomIdByPlayer(playerId: string): string | undefined {
    return this.playerRooms.get(playerId);
  }

  getGameState(roomId: string): GameState | undefined {
    return this.rooms.get(roomId)?.gameState;
  }
}
