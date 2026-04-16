import { useState } from 'react';
import { socket } from '../socket/socketClient';
import { useGameStore } from '../store/gameStore';

export default function EntryScreen() {
  const { playerName, setPlayerName, error } = useGameStore();
  const [roomId, setRoomId] = useState('');
  const [mode, setMode] = useState<'choose' | 'join'>('choose');

  const handleCreate = () => {
    if (!playerName.trim()) return;
    socket.emit('create_room', { playerName: playerName.trim() });
  };

  const handleJoin = () => {
    if (!playerName.trim() || !roomId.trim()) return;
    socket.emit('join_room', { roomId: roomId.trim().toUpperCase(), playerName: playerName.trim() });
  };

  return (
    <div className="min-h-svh flex items-center justify-center p-4">
      <div className="bg-felt-dark/80 backdrop-blur rounded-2xl p-8 w-full max-w-sm shadow-2xl border border-white/10">
        <div className="text-center mb-8">
          <div className="text-6xl mb-3">🃏</div>
          <h1 className="text-3xl font-bold text-yellow-400">大富豪</h1>
          <p className="text-white/60 text-sm mt-1">オンライン対戦</p>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-200 rounded-lg px-4 py-2 mb-4 text-sm">
            {error}
          </div>
        )}

        <div className="mb-5">
          <label className="block text-white/70 text-sm mb-1.5">プレイヤー名</label>
          <input
            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-yellow-400 transition-colors"
            placeholder="名前を入力"
            value={playerName}
            maxLength={12}
            onChange={(e) => setPlayerName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && mode === 'choose' && handleCreate()}
          />
        </div>

        {mode === 'choose' ? (
          <div className="space-y-3">
            <button
              className="btn-primary w-full py-3 text-base"
              onClick={handleCreate}
              disabled={!playerName.trim()}
            >
              ルームを作成
            </button>
            <button
              className="btn-secondary w-full py-3 text-base"
              onClick={() => setMode('join')}
              disabled={!playerName.trim()}
            >
              ルームに参加
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="block text-white/70 text-sm mb-1.5">ルームID</label>
              <input
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-yellow-400 transition-colors uppercase tracking-widest font-mono text-lg"
                placeholder="XXXXXX"
                value={roomId}
                maxLength={6}
                onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
              />
            </div>
            <button
              className="btn-primary w-full py-3 text-base"
              onClick={handleJoin}
              disabled={!playerName.trim() || roomId.length !== 6}
            >
              参加する
            </button>
            <button className="btn-secondary w-full" onClick={() => setMode('choose')}>
              戻る
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
