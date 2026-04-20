import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { existsSync } from 'fs';
import { GameState } from '../../shared/types';
import { sanitizeGameState } from './gameEngine';
import { RoomManager } from './roomManager';

const app = express();
if (process.env.NODE_ENV !== 'production') {
  app.use(cors());
}
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

const roomManager = new RoomManager();

// プレイヤーID → 名前のキャッシュ（切断時の通知に使用）
const playerNames = new Map<string, string>();

function broadcastGame(gameState: GameState) {
  gameState.players.forEach((player) => {
    const sanitized = sanitizeGameState(gameState, player.id);
    io.to(player.id).emit('game_updated', { gameState: sanitized });
  });
}

/**
 * 退出処理の共通ロジック（明示的退出 & disconnect 共用）
 */
function handleLeave(socketId: string) {
  const result = roomManager.leaveRoom(socketId);
  if (!result.roomId) return;

  const { roomId, room, state, leaverName, gameEnded } = result;

  if (gameEnded) {
    // ゲーム中断 → 残りプレイヤーをロビーへ戻す
    io.to(roomId).emit('player_left', { name: leaverName });
    io.to(roomId).emit('returned_to_lobby', { room });
    if (room) io.to(roomId).emit('room_updated', { room });
  } else if (state) {
    // ゲーム継続 → 退出通知 + 新しいゲーム状態
    io.to(roomId).emit('player_left', { name: leaverName });
    broadcastGame(state);
    if (room) io.to(roomId).emit('room_updated', { room });
  } else if (room) {
    // ロビー中の退出
    io.to(roomId).emit('room_updated', { room });
  }
}

io.on('connection', (socket) => {
  const pid = socket.id;
  console.log(`[+] ${pid}`);

  // ─── create_room ─────────────────────────────────────────────────────────
  socket.on('create_room', ({ playerName }: { playerName: string }) => {
    playerNames.set(pid, playerName);
    const { room, error } = roomManager.createRoom(pid, playerName);
    if (error) return socket.emit('error', { message: error });
    socket.join(room!.id);
    socket.emit('room_joined', { room, playerId: pid });
  });

  // ─── join_room ───────────────────────────────────────────────────────────
  socket.on('join_room', ({ roomId, playerName }: { roomId: string; playerName: string }) => {
    playerNames.set(pid, playerName);
    const { room, error } = roomManager.joinRoom(roomId, pid, playerName);
    if (error) return socket.emit('error', { message: error });
    socket.join(roomId);
    io.to(roomId).emit('room_updated', { room });
    socket.emit('room_joined', { room, playerId: pid });
  });

  // ─── update_rules ────────────────────────────────────────────────────────
  socket.on('update_rules', (rules: Record<string, boolean>) => {
    const { room, error } = roomManager.updateRules(pid, rules);
    if (error) return socket.emit('error', { message: error });
    io.to(room!.id).emit('room_updated', { room });
  });

  // ─── start_game ──────────────────────────────────────────────────────────
  socket.on('start_game', () => {
    const { gameState, roomId, room, error } = roomManager.startGame(pid);
    if (error) return socket.emit('error', { message: error });
    io.to(roomId!).emit('room_updated', { room });
    broadcastGame(gameState!);
    io.to(roomId!).emit('game_started');
  });

  // ─── play_cards ──────────────────────────────────────────────────────────
  socket.on('play_cards', ({ cardIds }: { cardIds: string[] }) => {
    const { state, roomId, error, announces } = roomManager.playCards(pid, cardIds);
    if (error) return socket.emit('error', { message: error });
    broadcastGame(state!);
    if (announces?.length) {
      io.to(roomId!).emit('announce', { messages: announces });
    }
    if (state!.pendingAction) {
      const pa = state!.pendingAction;
      io.to(pa.playerId).emit('request_select', {
        action: pa.type === 'sevenPass' ? 'pass' : 'discard',
        count: pa.count,
      });
    }
    if (state!.phase === 'finished') {
      io.to(roomId!).emit('game_over', { rankings: state!.rankings });
    }
  });

  // ─── pass ────────────────────────────────────────────────────────────────
  socket.on('pass', () => {
    const { state, error } = roomManager.passPlay(pid);
    if (error) return socket.emit('error', { message: error });
    broadcastGame(state!);
  });

  // ─── select_cards ────────────────────────────────────────────────────────
  socket.on(
    'select_cards',
    ({ cardIds, action }: { cardIds: string[]; action: 'pass' | 'discard' }) => {
      const { state, roomId, error, announces } = roomManager.selectCards(pid, cardIds, action);
      if (error) return socket.emit('error', { message: error });
      broadcastGame(state!);
      if (announces?.length) {
        io.to(roomId!).emit('announce', { messages: announces });
      }
      if (state!.phase === 'finished') {
        io.to(roomId!).emit('game_over', { rankings: state!.rankings });
      }
    }
  );

  // ─── play_again（ゲーム終了後に同じルームで再スタート）─────────────────
  socket.on('play_again', () => {
    const roomId = roomManager.getRoomIdByPlayer(pid);
    if (!roomId) return socket.emit('error', { message: 'ルームに参加していません' });
    const { room, error } = roomManager.resetGame(pid);
    if (error) return socket.emit('error', { message: error });
    // 全員をロビーに戻す
    io.to(roomId).emit('returned_to_lobby', { room });
    io.to(roomId).emit('room_updated', { room });
  });

  // ─── leave_room（明示的退出）──────────────────────────────────────────────
  socket.on('leave_room', () => {
    handleLeave(pid);
    playerNames.delete(pid);
  });

  // ─── disconnect（ブラウザを閉じた・接続切断）─────────────────────────────
  socket.on('disconnect', () => {
    console.log(`[-] ${pid}`);
    handleLeave(pid);
    playerNames.delete(pid);
  });
});

// ─── 静的ファイル配信（本番ビルド時のみ）──────────────────────────────────
const clientDist = path.join(__dirname, '../../../../client/dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
  console.log(`Serving static files from: ${clientDist}`);
}

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
