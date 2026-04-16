import { Card, SUIT_SYMBOLS, RANK_LABELS } from '@shared/types';

interface Props {
  card: Card;
  selected?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  faceDown?: boolean;
  disabled?: boolean;
}

// Tailwind のパージ対象になり得るサイズクラスをインラインスタイルに変更
const SIZES: Record<string, React.CSSProperties> = {
  sm: { width: '2.25rem', height: '3.5rem', fontSize: '0.7rem' },
  md: { width: '3.5rem',  height: '5rem',   fontSize: '0.85rem' },
  lg: { width: '4rem',    height: '6rem',   fontSize: '1rem' },
};

function getRankLabel(card: Card): string {
  if (card.rank === 'joker') return 'JK';
  return RANK_LABELS[String(card.rank)] ?? String(card.rank);
}

import React from 'react';

export default function CardComponent({
  card,
  selected,
  onClick,
  size = 'md',
  faceDown,
  disabled,
}: Props) {
  const isRed  = card.suit === 'hearts' || card.suit === 'diamonds';
  const isJoker = card.rank === 'joker';
  const sizeStyle = SIZES[size];

  const baseStyle: React.CSSProperties = {
    ...sizeStyle,
    boxSizing: 'border-box',
    flexShrink: 0,
  };

  if (faceDown) {
    return (
      <div
        style={{
          ...baseStyle,
          background: 'repeating-linear-gradient(45deg,#1e3a5f,#1e3a5f 3px,#1a3355 3px,#1a3355 6px)',
          borderRadius: '0.5rem',
          border: '2px solid #2563eb',
        }}
      />
    );
  }

  return (
    <div
      onClick={!disabled ? onClick : undefined}
      style={baseStyle}
      className={[
        'card',
        selected   ? 'card-selected' : '',
        isJoker    ? 'card-joker'    : '',
        onClick && !disabled ? 'card-hoverable' : '',
        disabled   ? 'card-disabled' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {isJoker ? (
        <div className="flex flex-col items-center justify-center h-full text-center">
          <span style={{ fontSize: '0.6em', color: '#7c3aed', fontWeight: 'bold', lineHeight: 1 }}>
            JOKER
          </span>
          <span style={{ fontSize: '1.2em' }}>★</span>
        </div>
      ) : (
        <div
          className="flex flex-col items-start justify-between h-full"
          style={{ padding: '3px', color: isRed ? '#dc2626' : '#111827' }}
        >
          <div style={{ lineHeight: 1 }}>
            <div style={{ fontWeight: 'bold', lineHeight: 1 }}>{getRankLabel(card)}</div>
            <div style={{ fontSize: '0.85em' }}>{SUIT_SYMBOLS[card.suit]}</div>
          </div>
          <div style={{ alignSelf: 'flex-end', transform: 'rotate(180deg)', lineHeight: 1 }}>
            <div style={{ fontWeight: 'bold', lineHeight: 1 }}>{getRankLabel(card)}</div>
            <div style={{ fontSize: '0.85em' }}>{SUIT_SYMBOLS[card.suit]}</div>
          </div>
        </div>
      )}
    </div>
  );
}
