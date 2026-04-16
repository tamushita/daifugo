import { Card } from '@shared/types';
import CardComponent from './CardComponent';

interface Props {
  field: Card[];
  isRevolution: boolean;
  isJackBack: boolean;
  currentSuit: string | null;
}

const SUIT_NAMES: Record<string, string> = {
  spades: '♠スペード',
  hearts: '♥ハート',
  diamonds: '♦ダイヤ',
  clubs: '♣クラブ',
};

export default function DiscardPile({ field, isRevolution, isJackBack, currentSuit }: Props) {
  const reversed = isRevolution !== isJackBack;

  return (
    <div className="flex flex-col items-center gap-2">
      {/* 状態バッジ */}
      <div className="flex flex-wrap gap-1.5 justify-center">
        {isRevolution && (
          <span className="bg-red-500/80 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            🔄 革命中
          </span>
        )}
        {isJackBack && (
          <span className="bg-orange-500/80 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            J Jバック中
          </span>
        )}
        {currentSuit && (
          <span className="bg-blue-500/80 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            {SUIT_NAMES[currentSuit] ?? currentSuit}縛り
          </span>
        )}
      </div>

      {/* 場のカード */}
      <div className="flex items-center gap-1.5 min-h-24">
        {field.length === 0 ? (
          <div className="w-14 h-20 border-2 border-dashed border-white/20 rounded-lg flex items-center justify-center text-white/30 text-xs text-center">
            場<br />空き
          </div>
        ) : (
          field.map((card) => (
            <CardComponent key={card.id} card={card} size="md" />
          ))
        )}
      </div>
    </div>
  );
}
