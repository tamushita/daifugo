import { v4 as uuidv4 } from 'uuid';
import { RuleConfig, DEFAULT_RULES, GameState, RoomState } from '../../shared/types';
import {
  createInitialGameState,
  playCards,
  passPlay,
  selectCards,
  disconnectPlayer,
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

  playCards(
    playerId: string,
    cardIds: string[]
  ): {
    state?: GameState;
    roomId?: string;
    error?: string;
  } {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return { error: 'ルームに参加していません' };
    const room = this.rooms.get(roomId)!;
    if (!room.gameState) return { error: 'ゲームが開始していません' };

    const { state, error } = playCards(room.gameState, playerId, cardIds);
    if (error) return { error };
    room.gameState = state;
    if (state.phase === 'finished') room.phase = 'finished';
    return { state, roomId };
  }

  passPlay(playerId: string): {
    state?: GameState;
    roomId?: string;
    error?: string;
  } {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return { error: 'ルームに参加していません' };
    const room = this.rooms.get(roomId)!;
    if (!room.gameState) return { error: 'ゲームが開始していません' };

    const { state, error } = passPlay(room.gameState, playerId);
    if (error) return { error };
    room.gameState = state;
    return { state, roomId };
  }

  selectCards(
    playerId: string,
    cardIds: string[],
    action: 'pass' | 'discard'
  ): {
    state?: GameState;
    roomId?: string;
    error?: string;
  } {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return { error: 'ルームに参加していません' };
    const room = this.rooms.get(roomId)!;
    if (!room.gameState) return { error: 'ゲームが開始していません' };

    const { state, error } = selectCards(room.gameState, playerId, cardIds, action);
    if (error) return { error };
    room.gameState = state;
    if (state.phase === 'finished') room.phase = 'finished';
    return { state, roomId };
  }

  handleDisconnect(playerId: string): {
    roomId?: string;
    state?: GameState;
    room?: RoomState;
  } {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return {};
    this.playerRooms.delete(playerId);

    const room = this.rooms.get(roomId);
    if (!room) return {};

    room.players = room.players.map((p) =>
      p.id !== playerId ? p : { ...p, isConnected: false }
    );

    if (room.gameState) {
      room.gameState = disconnectPlayer(room.gameState, playerId);
      return { roomId, state: room.gameState, room: this.toRoomState(room) };
    }

    // ロビー中に切断: ホストが抜けたら次の人に委譲
    if (room.hostId === playerId) {
      const next = room.players.find((p) => p.isConnected && p.id !== playerId);
      if (next) {
        room.hostId = next.id;
      } else {
        this.rooms.delete(roomId);
        return { roomId };
      }
    }

    return { roomId, room: this.toRoomState(room) };
  }

  getRoomIdByPlayer(playerId: string): string | undefined {
    return this.playerRooms.get(playerId);
  }

  getGameState(roomId: string): GameState | undefined {
    return this.rooms.get(roomId)?.gameState;
  }
}
