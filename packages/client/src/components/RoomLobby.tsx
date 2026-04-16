import { useGameStore } from '../store/gameStore';
import { socket } from '../socket/socketClient';
import RuleSettings from './RuleSettings';

interface Props {
  onLeave: () => void;
}

export default function RoomLobby({ onLeave }: Props) {
  const { roomState, playerId, error } = useGameStore();
  if (!roomState) return null;

  const isHost = roomState.hostId === playerId;

  const handleStart = () => socket.emit('start_game');

  const handleCopyId = () => navigator.clipboard.writeText(roomState.id);

  const handleLeave = () => {
    if (window.confirm('ルームから退出しますか？')) {
      onLeave();
    }
  };

  return (
    <div className="min-h-svh flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">

        {/* ヘッダー */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-yellow-400">ゲームロビー</h1>
          <button
            onClick={handleLeave}
            className="text-sm text-white/50 hover:text-red-400 transition-colors px-3 py-1.5 rounded-lg hover:bg-white/10"
          >
            退出する
          </button>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-200 rounded-lg px-4 py-2 text-sm">
            {error}
          </div>
        )}

        {/* ルームID */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
          <p className="text-white/50 text-xs mb-1">ルームID（友達に共有）</p>
          <div className="flex items-center gap-3">
            <span className="text-3xl font-mono font-bold text-yellow-400 tracking-widest">
              {roomState.id}
            </span>
            <button
              onClick={handleCopyId}
              className="text-xs text-white/50 hover:text-white transition-colors bg-white/10 rounded-lg px-3 py-1.5"
            >
              コピー
            </button>
          </div>
        </div>

        {/* プレイヤー一覧 */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
          <h3 className="font-bold text-white mb-3">
            プレイヤー ({roomState.players.length}/4)
          </h3>
          <div className="space-y-2">
            {roomState.players.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-3 bg-white/5 rounded-lg px-3 py-2"
              >
                <span className={`w-2 h-2 rounded-full ${p.isConnected ? 'bg-green-400' : 'bg-gray-500'}`} />
                <span className="text-white font-medium flex-1">{p.name}</span>
                {p.id === roomState.hostId && (
                  <span className="text-xs text-yellow-400 bg-yellow-400/10 rounded px-2 py-0.5">
                    ホスト
                  </span>
                )}
                {p.id === playerId && (
                  <span className="text-xs text-white/40">あなた</span>
                )}
              </div>
            ))}
            {Array.from({ length: 4 - roomState.players.length }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="flex items-center gap-3 bg-white/5 rounded-lg px-3 py-2 opacity-30"
              >
                <span className="w-2 h-2 rounded-full bg-gray-600" />
                <span className="text-white/40 text-sm">参加待ち...</span>
              </div>
            ))}
          </div>
        </div>

        {/* ルール設定 */}
        <RuleSettings rules={roomState.rules} isHost={isHost} />

        {/* 開始ボタン */}
        {isHost ? (
          <button
            className="btn-primary w-full py-4 text-lg"
            onClick={handleStart}
            disabled={roomState.players.length < 2}
          >
            {roomState.players.length < 2 ? 'あと1人必要です' : 'ゲーム開始！'}
          </button>
        ) : (
          <p className="text-center text-white/40 text-sm py-2">
            ホストがゲームを開始するのを待っています…
          </p>
        )}
      </div>
    </div>
  );
}
