import { useEffect, useCallback } from 'react';
import { socket } from './socket/socketClient';
import { useGameStore } from './store/gameStore';
import { RoomState, GameState, Player } from '@shared/types';
import RoomLobby from './components/RoomLobby';
import GameBoard from './components/GameBoard';
import EntryScreen from './components/EntryScreen';
import FinishedScreen from './components/FinishedScreen';

export default function App() {
  const {
    phase,
    setPhase,
    setPlayerId,
    setRoomState,
    setGameState,
    setError,
    setNotification,
    setSelectRequest,
    pushToast,
    reset,
  } = useGameStore();

  // 退出処理（退出ボタン・beforeunload 共用）
  const handleLeave = useCallback(() => {
    socket.emit('leave_room');
    reset();
  }, [reset]);

  useEffect(() => {
    socket.connect();

    // ─── サーバーイベント ──────────────────────────────────────────────────

    socket.on('room_joined', ({ room, playerId }: { room: RoomState; playerId: string }) => {
      setPlayerId(playerId);
      setRoomState(room);
      setPhase('lobby');
    });

    socket.on('room_updated', ({ room }: { room: RoomState }) => {
      setRoomState(room);
    });

    socket.on('game_started', () => {
      setPhase('game');
    });

    socket.on('game_updated', ({ gameState }: { gameState: GameState }) => {
      setGameState(gameState);
    });

    socket.on('request_select', ({ action, count }: { action: 'pass' | 'discard'; count: number }) => {
      setSelectRequest({ action, count });
    });

    // 誰かが退出したときの通知
    socket.on('player_left', ({ name }: { name: string }) => {
      setNotification(`${name} が退出しました`);
      setTimeout(() => setNotification(null), 3000);
    });

    // ゲーム中断 → ロビーへ戻る
    socket.on('returned_to_lobby', ({ room }: { room: RoomState | null }) => {
      setSelectRequest(null);
      setGameState(null);
      if (room) setRoomState(room);
      setPhase(room ? 'lobby' : 'entry');
    });

    socket.on('game_over', ({ rankings }: { rankings: Player[] }) => {
      setPhase('finished');
    });

    socket.on('announce', ({ messages }: { messages: string[] }) => {
      messages.forEach((msg) => pushToast(msg));
    });

    socket.on('error', ({ message }: { message: string }) => {
      setError(message);
      setTimeout(() => setError(null), 3000);
    });

    socket.on('disconnect', () => {
      setError('サーバーとの接続が切れました');
    });

    // ─── ブラウザを閉じたときの退出通知 ───────────────────────────────────
    // disconnect イベントはサーバー側でも検知するが、
    // beforeunload で明示的に emit することで即時処理できる
    const handleBeforeUnload = () => {
      socket.emit('leave_room');
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      socket.off('room_joined');
      socket.off('room_updated');
      socket.off('game_started');
      socket.off('game_updated');
      socket.off('request_select');
      socket.off('player_left');
      socket.off('returned_to_lobby');
      socket.off('game_over');
      socket.off('announce');
      socket.off('error');
      socket.off('disconnect');
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  return (
    <div className="min-h-svh bg-felt">
      {phase === 'entry'    && <EntryScreen />}
      {phase === 'lobby'    && <RoomLobby onLeave={handleLeave} />}
      {phase === 'game'     && <GameBoard onLeave={handleLeave} />}
      {phase === 'finished' && <FinishedScreen />}
    </div>
  );
}
