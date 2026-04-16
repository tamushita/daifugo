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
// 開発時のみCORSを全開放（本番はフロントをExpressが配信するので不要）
if (process.env.NODE_ENV !== 'production') {
  app.use(cors());
}
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const roomManager = new RoomManager();

function broadcastGame(gameState: GameState) {
  gameState.players.forEach((player) => {
    const sanitized = sanitizeGameState(gameState, player.id);
    io.to(player.id).emit('game_updated', { gameState: sanitized });
  });
}

io.on('connection', (socket) => {
  const pid = socket.id;
  console.log(`[+] ${pid}`);

  // ─── create_room ──────────────────────────────────────────────────────────
  socket.on('create_room', ({ playerName }: { playerName: string }) => {
    const { room, error } = roomManager.createRoom(pid, playerName);
    if (error) return socket.emit('error', { message: error });
    socket.join(room!.id);
    socket.emit('room_joined', { room, playerId: pid });
  });

  // ─── join_room ────────────────────────────────────────────────────────────
  socket.on('join_room', ({ roomId, playerName }: { roomId: string; playerName: string }) => {
    const { room, error } = roomManager.joinRoom(roomId, pid, playerName);
    if (error) return socket.emit('error', { message: error });
    socket.join(roomId);
    io.to(roomId).emit('room_updated', { room });
    socket.emit('room_joined', { room, playerId: pid });
  });

  // ─── update_rules ─────────────────────────────────────────────────────────
  socket.on('update_rules', (rules: Record<string, boolean>) => {
    const { room, error } = roomManager.updateRules(pid, rules);
    if (error) return socket.emit('error', { message: error });
    io.to(room!.id).emit('room_updated', { room });
  });

  // ─── start_game ───────────────────────────────────────────────────────────
  socket.on('start_game', () => {
    const { gameState, roomId, room, error } = roomManager.startGame(pid);
    if (error) return socket.emit('error', { message: error });
    io.to(roomId!).emit('room_updated', { room });
    broadcastGame(gameState!);
    io.to(roomId!).emit('game_started');
  });

  // ─── play_cards ───────────────────────────────────────────────────────────
  socket.on('play_cards', ({ cardIds }: { cardIds: string[] }) => {
    const { state, roomId, error } = roomManager.playCards(pid, cardIds);
    if (error) return socket.emit('error', { message: error });
    broadcastGame(state!);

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

  // ─── pass ─────────────────────────────────────────────────────────────────
  socket.on('pass', () => {
    const { state, error } = roomManager.passPlay(pid);
    if (error) return socket.emit('error', { message: error });
    broadcastGame(state!);
  });

  // ─── select_cards ─────────────────────────────────────────────────────────
  socket.on(
    'select_cards',
    ({ cardIds, action }: { cardIds: string[]; action: 'pass' | 'discard' }) => {
      const { state, roomId, error } = roomManager.selectCards(pid, cardIds, action);
      if (error) return socket.emit('error', { message: error });
      broadcastGame(state!);
      if (state!.phase === 'finished') {
        io.to(roomId!).emit('game_over', { rankings: state!.rankings });
      }
    }
  );

  // ─── disconnect ───────────────────────────────────────────────────────────
  socket.on('disconnect', () => {
    console.log(`[-] ${pid}`);
    const { roomId, state, room } = roomManager.handleDisconnect(pid);
    if (!roomId) return;
    if (state) broadcastGame(state);
    if (room) io.to(roomId).emit('room_updated', { room });
  });
});

// ─── 静的ファイル配信（本番: packages/client/dist が存在する場合）──────────
// tsc でコンパイル後、__dirname = packages/server/dist/server/src/
// 4階層上 = packages/ なので ../../../../client/dist = packages/client/dist
const clientDist = path.join(__dirname, '../../../../client/dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  // SPA フォールバック（ルートハンドラは Socket.io 処理後に配置）
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
  console.log(`Serving static files from: ${clientDist}`);
}

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
