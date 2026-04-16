import { useState } from 'react';
import { Card } from '@shared/types';
import CardComponent from './CardComponent';
import { socket } from '../socket/socketClient';
import { useGameStore } from '../store/gameStore';

interface Props {
  action: 'pass' | 'discard';
  count: number;
  hand: Card[];
}

const SORT_ORDER = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 1, 2];
function sortCards(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => {
    if (a.rank === 'joker') return 1;
    if (b.rank === 'joker') return -1;
    return SORT_ORDER.indexOf(a.rank as number) - SORT_ORDER.indexOf(b.rank as number);
  });
}

export default function CardSelectModal({ action, count, hand }: Props) {
  const [selected, setSelected] = useState<Card[]>([]);
  const { setSelectRequest } = useGameStore();
  const sorted = sortCards(hand);

  const toggle = (card: Card) => {
    const exists = selected.some((c) => c.id === card.id);
    if (exists) {
      setSelected(selected.filter((c) => c.id !== card.id));
    } else if (selected.length < count) {
      setSelected([...selected, card]);
    }
  };

  const handleConfirm = () => {
    socket.emit('select_cards', { cardIds: selected.map((c) => c.id), action });
    setSelectRequest(null);
    setSelected([]);
  };

  const title = action === 'pass' ? `7渡し — ${count}枚選んで渡す` : `10捨て — ${count}枚選んで捨てる`;
  const confirmLabel = action === 'pass' ? '渡す' : '捨てる';

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-felt-dark border border-white/20 rounded-2xl p-6 w-full max-w-lg shadow-2xl">
        <h2 className="text-lg font-bold text-yellow-400 mb-1">{title}</h2>
        <p className="text-white/50 text-sm mb-5">
          {selected.length}/{count}枚選択中
        </p>

        <div className="flex flex-wrap gap-2 justify-center mb-6 min-h-24">
          {sorted.map((card) => {
            const isSelected = selected.some((c) => c.id === card.id);
            return (
              <CardComponent
                key={card.id}
                card={card}
                selected={isSelected}
                onClick={() => toggle(card)}
                size="md"
              />
            );
          })}
        </div>

        <button
          className="btn-primary w-full py-3 text-base"
          onClick={handleConfirm}
          disabled={selected.length !== count}
        >
          {confirmLabel} ({selected.length}/{count}枚)
        </button>
      </div>
    </div>
  );
}
