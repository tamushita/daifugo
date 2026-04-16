import { Player } from '@shared/types';
import CardComponent from './CardComponent';

interface Props {
  player: Player;
  isCurrentTurn: boolean;
  isSelf?: boolean;
  position?: 'top' | 'left' | 'right';
}

const RANK_TITLES: Record<number, string> = {
  1: '大富豪',
  2: '富豪',
  3: '貧民',
  4: '大貧民',
};

export default function PlayerInfo({ player, isCurrentTurn, isSelf, position = 'top' }: Props) {
  const finished = player.finalRank !== undefined;

  return (
    <div className={`flex flex-col items-center gap-1.5 ${isSelf ? '' : 'opacity-90'}`}>
      {/* 名前・ターン表示 */}
      <div
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
          isCurrentTurn
            ? 'bg-yellow-400 text-gray-900 shadow-lg shadow-yellow-400/40'
            : 'bg-black/30 text-white/80'
        }`}
      >
        <span
          className={`w-2 h-2 rounded-full ${player.isConnected ? 'bg-green-400' : 'bg-gray-500'}`}
        />
        <span>{player.name}</span>
        {finished && (
          <span className="text-xs font-bold text-purple-700 bg-purple-100 rounded px-1">
            {RANK_TITLES[player.finalRank!]}
          </span>
        )}
      </div>

      {/* 手札（裏向き） */}
      {!isSelf && !finished && (
        <div className="flex gap-1">
          {Array.from({ length: Math.min(player.handCount, 8) }).map((_, i) => (
            <CardComponent key={i} card={{ id: `back-${i}`, suit: 'spades', rank: 3 }} faceDown size="sm" />
          ))}
          {player.handCount > 8 && (
            <div className="text-white/60 text-xs self-center ml-1">+{player.handCount - 8}</div>
          )}
        </div>
      )}
    </div>
  );
}
