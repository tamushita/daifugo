import { useEffect } from 'react';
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
    gameState,
    reset,
  } = useGameStore();

  useEffect(() => {
    socket.connect();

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

    socket.on('player_skipped', ({ playerId }: { playerId: string }) => {
      setNotification(`プレイヤーがスキップされました`);
      setTimeout(() => setNotification(null), 2000);
    });

    socket.on('game_over', ({ rankings }: { rankings: Player[] }) => {
      setPhase('finished');
    });

    socket.on('error', ({ message }: { message: string }) => {
      setError(message);
      setTimeout(() => setError(null), 3000);
    });

    socket.on('disconnect', () => {
      setError('サーバーとの接続が切れました');
    });

    return () => {
      socket.off('room_joined');
      socket.off('room_updated');
      socket.off('game_started');
      socket.off('game_updated');
      socket.off('request_select');
      socket.off('player_skipped');
      socket.off('game_over');
      socket.off('error');
      socket.off('disconnect');
    };
  }, []);

  return (
    <div className="min-h-svh bg-felt">
      {phase === 'entry' && <EntryScreen />}
      {phase === 'lobby' && <RoomLobby />}
      {phase === 'game' && <GameBoard />}
      {phase === 'finished' && <FinishedScreen />}
    </div>
  );
}
