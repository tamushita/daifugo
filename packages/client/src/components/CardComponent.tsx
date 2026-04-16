import { Card, SUIT_SYMBOLS, RANK_LABELS } from '@shared/types';

interface Props {
  card: Card;
  selected?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  faceDown?: boolean;
  disabled?: boolean;
}

function getRankLabel(card: Card): string {
  if (card.rank === 'joker') return 'JK';
  const label = RANK_LABELS[String(card.rank)];
  return label ?? String(card.rank);
}

export default function CardComponent({ card, selected, onClick, size = 'md', faceDown, disabled }: Props) {
  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const isJoker = card.rank === 'joker';

  const sizeClasses = {
    sm: 'w-9 h-14 text-xs',
    md: 'w-14 h-20 text-base',
    lg: 'w-16 h-24 text-lg',
  };

  if (faceDown) {
    return (
      <div className={`card ${sizeClasses[size]} bg-blue-800 border-blue-600 flex items-center justify-center`}>
        <div className="w-full h-full rounded-lg bg-[repeating-linear-gradient(45deg,#1e3a5f,#1e3a5f_3px,#1a3355_3px,#1a3355_6px)]" />
      </div>
    );
  }

  return (
    <div
      onClick={!disabled ? onClick : undefined}
      className={[
        'card',
        sizeClasses[size],
        selected ? 'card-selected' : '',
        isJoker ? 'bg-gradient-to-br from-purple-50 to-pink-50' : '',
        onClick && !disabled ? 'hover:shadow-lg hover:-translate-y-1' : '',
        disabled ? 'cursor-not-allowed opacity-50' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {isJoker ? (
        <div className="flex flex-col items-center justify-center h-full text-center">
          <span className="text-purple-600 font-bold leading-none" style={{ fontSize: '0.65em' }}>
            JOKER
          </span>
          <span className="text-xl">★</span>
        </div>
      ) : (
        <div className={`flex flex-col items-start justify-between h-full p-1 ${isRed ? 'card-red' : 'card-black'}`}>
          <div className="leading-none">
            <div className="font-bold leading-none" style={{ fontSize: '0.8em' }}>
              {getRankLabel(card)}
            </div>
            <div style={{ fontSize: '0.7em' }}>{SUIT_SYMBOLS[card.suit]}</div>
          </div>
          <div className="self-end rotate-180 leading-none">
            <div className="font-bold leading-none" style={{ fontSize: '0.8em' }}>
              {getRankLabel(card)}
            </div>
            <div style={{ fontSize: '0.7em' }}>{SUIT_SYMBOLS[card.suit]}</div>
          </div>
        </div>
      )}
    </div>
  );
}
