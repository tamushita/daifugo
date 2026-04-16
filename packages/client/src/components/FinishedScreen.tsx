import { useGameStore } from '../store/gameStore';
import { socket } from '../socket/socketClient';

const RANK_TITLES = ['大富豪', '富豪', '貧民', '大貧民'];
const RANK_ICONS = ['👑', '🥈', '🥉', '💀'];
const RANK_COLORS = [
  'text-yellow-400',
  'text-gray-300',
  'text-amber-600',
  'text-red-400',
];

export default function FinishedScreen() {
  const { gameState, playerId, reset } = useGameStore();
  const rankings = gameState?.rankings ?? [];

  const handlePlayAgain = () => {
    reset();
    socket.disconnect();
    socket.connect();
  };

  return (
    <div className="min-h-svh flex items-center justify-center p-4">
      <div className="bg-felt-dark/80 backdrop-blur rounded-2xl p-8 w-full max-w-sm shadow-2xl border border-white/10 text-center">
        <div className="text-5xl mb-2">🏆</div>
        <h1 className="text-2xl font-bold text-yellow-400 mb-6">ゲーム終了</h1>

        <div className="space-y-3 mb-8">
          {rankings.map((player, i) => {
            const rank = (player.finalRank ?? i + 1) - 1;
            const isMe = player.id === playerId;
            return (
              <div
                key={player.id}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 ${
                  isMe ? 'bg-white/15 ring-1 ring-yellow-400/50' : 'bg-white/5'
                }`}
              >
                <span className="text-2xl w-8">{RANK_ICONS[rank] ?? '🃏'}</span>
                <div className="flex-1 text-left">
                  <div className={`font-bold ${RANK_COLORS[rank] ?? 'text-white'}`}>
                    {RANK_TITLES[rank] ?? `${rank + 1}位`}
                  </div>
                  <div className="text-white/70 text-sm">
                    {player.name}
                    {isMe && <span className="text-white/40 text-xs ml-1">（あなた）</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button className="btn-primary w-full py-3 text-base" onClick={handlePlayAgain}>
          もう一度プレイ
        </button>
      </div>
    </div>
  );
}
