import { Card } from '@shared/types';
import CardComponent from './CardComponent';
import { useGameStore } from '../store/gameStore';
import { socket } from '../socket/socketClient';

interface Props {
  hand: Card[];
  isMyTurn: boolean;
  fieldCount: number;
  disabled?: boolean;
}

// カードを強さ順にソート (3が最弱、ジョーカーが最強)
const SORT_ORDER = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 1, 2];
function sortCards(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => {
    if (a.rank === 'joker') return 1;
    if (b.rank === 'joker') return -1;
    return SORT_ORDER.indexOf(a.rank as number) - SORT_ORDER.indexOf(b.rank as number);
  });
}

export default function HandCards({ hand, isMyTurn, fieldCount, disabled }: Props) {
  const { selectedCards, toggleCard, clearSelectedCards } = useGameStore();
  const sorted = sortCards(hand);

  const handlePlay = () => {
    if (selectedCards.length === 0) return;
    socket.emit('play_cards', { cardIds: selectedCards.map((c) => c.id) });
    clearSelectedCards();
  };

  const handlePass = () => {
    socket.emit('pass');
    clearSelectedCards();
  };

  const canPlay = isMyTurn && selectedCards.length > 0 && !disabled;
  const canPass = isMyTurn && fieldCount > 0 && !disabled;

  return (
    <div className="flex flex-col items-center gap-3">
      {/* 手札 */}
      <div className="flex flex-wrap justify-center gap-1 px-2">
        {sorted.map((card) => {
          const isSelected = selectedCards.some((c) => c.id === card.id);
          return (
            <CardComponent
              key={card.id}
              card={card}
              selected={isSelected}
              onClick={() => toggleCard(card)}
              size="lg"
              disabled={!isMyTurn || disabled}
            />
          );
        })}
      </div>

      {/* アクションボタン */}
      <div className="flex gap-3">
        <button
          className="btn-primary px-8 py-3"
          onClick={handlePlay}
          disabled={!canPlay}
        >
          出す
          {selectedCards.length > 0 && ` (${selectedCards.length}枚)`}
        </button>
        <button
          className="btn-secondary px-6 py-3"
          onClick={handlePass}
          disabled={!canPass}
        >
          パス
        </button>
      </div>

      {!isMyTurn && (
        <p className="text-white/40 text-sm">他のプレイヤーのターンです…</p>
      )}
    </div>
  );
}
