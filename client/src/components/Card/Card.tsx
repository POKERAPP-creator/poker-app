import { Card as CardType } from '../../types';

interface CardProps {
  card?: CardType;
  faceDown?: boolean;
  small?: boolean;
  highlight?: boolean;
  dealDelay?: number;
}

const SUIT_SYMBOLS: Record<string, string> = {
  h: '♥',
  d: '♦',
  c: '♣',
  s: '♠',
};

const SUIT_COLORS: Record<string, string> = {
  h: 'text-red-500',
  d: 'text-red-500',
  c: 'text-gray-900',
  s: 'text-gray-900',
};

function displayRank(rank: string): string {
  return rank === 'T' ? '10' : rank;
}

export function Card({ card, faceDown = false, small = false, highlight = false, dealDelay = 0 }: CardProps) {
  const size = small
    ? 'w-8 h-12 text-xs'
    : 'w-14 h-20 text-sm';

  const style = dealDelay > 0 ? { animationDelay: `${dealDelay}ms` } : {};

  if (faceDown || !card) {
    return (
      <div
        className={`${size} rounded-md flex items-center justify-center font-bold select-none card-deal`}
        style={{
          ...style,
          background: 'linear-gradient(135deg, #1a237e 0%, #283593 50%, #1a237e 100%)',
          border: '2px solid #3949ab',
          boxShadow: '0 2px 6px rgba(0,0,0,0.5)',
        }}
      >
        <span className="text-blue-300 opacity-50 text-lg">♠</span>
      </div>
    );
  }

  const suitColor = SUIT_COLORS[card.suit];
  const symbol = SUIT_SYMBOLS[card.suit];
  const rank = displayRank(card.rank);

  return (
    <div
      className={`${size} rounded-md bg-white flex flex-col justify-between p-1 select-none card-deal ${
        highlight ? 'ring-2 ring-yellow-400' : ''
      }`}
      style={{
        ...style,
        border: highlight ? '2px solid #fbbf24' : '2px solid #e5e7eb',
        boxShadow: highlight
          ? '0 0 12px rgba(251,191,36,0.8)'
          : '0 2px 6px rgba(0,0,0,0.4)',
      }}
    >
      <span className={`${suitColor} font-black leading-none`}>{rank}</span>
      <span className={`${suitColor} font-black text-center leading-none ${small ? 'text-xs' : 'text-base'}`}>
        {symbol}
      </span>
      <span className={`${suitColor} font-black leading-none self-end rotate-180`}>{rank}</span>
    </div>
  );
}
