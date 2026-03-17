import { PlayerState, GamePhase } from '../../types';
import { Card } from '../Card/Card';

interface PlayerProps {
  player: PlayerState;
  isMe: boolean;
  isCurrentTurn: boolean;
  phase: GamePhase;
  timeLeft: number;
  winners: string[];
}

const STATUS_BADGE: Record<string, { label: string; color: string }> = {
  folded: { label: 'FOLD', color: 'bg-gray-700 text-gray-400' },
  'all-in': { label: 'ALL IN', color: 'bg-yellow-600 text-yellow-100' },
  'sitting-out': { label: 'AWAY', color: 'bg-gray-800 text-gray-500' },
};

export function Player({ player, isMe, isCurrentTurn, phase, timeLeft, winners }: PlayerProps) {
  const isWinner = winners.includes(player.id);
  const showCards = phase === 'showdown' || isMe;
  const hasFolded = player.status === 'folded';

  return (
    <div
      className={`flex flex-col items-center gap-1 transition-all duration-300 ${
        hasFolded ? 'opacity-40' : ''
      }`}
    >
      {/* Cards */}
      <div className="flex gap-1 mb-1">
        {player.holeCards.length > 0 ? (
          player.holeCards.map((card, i) => (
            <Card
              key={i}
              card={card}
              faceDown={!showCards}
              small
              highlight={isWinner}
              dealDelay={i * 150}
            />
          ))
        ) : (
          phase !== 'waiting' && !hasFolded && (
            <>
              <Card faceDown small />
              <Card faceDown small />
            </>
          )
        )}
      </div>

      {/* Player info box */}
      <div
        className={`relative px-2 py-1 rounded-lg min-w-[90px] text-center transition-all duration-300 ${
          isCurrentTurn ? 'active-player-glow' : ''
        } ${isWinner ? 'winner-glow' : ''}`}
        style={{
          background: isMe
            ? 'linear-gradient(135deg, #1e3a5f, #0f2a47)'
            : 'linear-gradient(135deg, #1a1a2e, #16213e)',
          border: isCurrentTurn
            ? '2px solid #fbbf24'
            : isMe
            ? '2px solid #3b82f6'
            : '2px solid #374151',
        }}
      >
        {/* Dealer / Blind badges */}
        <div className="flex justify-center gap-1 mb-0.5">
          {player.isDealer && (
            <span className="bg-white text-black text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center">
              D
            </span>
          )}
          {player.isSmallBlind && (
            <span className="bg-blue-500 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center">
              SB
            </span>
          )}
          {player.isBigBlind && (
            <span className="bg-orange-500 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center">
              BB
            </span>
          )}
        </div>

        <p
          className="font-semibold text-xs truncate max-w-[80px]"
          style={{ color: isMe ? '#93c5fd' : '#e5e7eb' }}
        >
          {player.name}
          {isMe && ' (tú)'}
        </p>

        <p className="text-yellow-400 font-bold text-xs">
          ${player.chips.toLocaleString()}
        </p>

        {player.bet > 0 && (
          <p className="text-green-400 text-[10px]">apuesta: ${player.bet}</p>
        )}

        {player.handDescription && phase === 'showdown' && (
          <p className="text-yellow-300 text-[9px] mt-0.5 font-medium">{player.handDescription}</p>
        )}

        {/* Status badges */}
        {player.status in STATUS_BADGE && (
          <span
            className={`text-[9px] font-bold px-1.5 py-0.5 rounded mt-0.5 inline-block ${
              STATUS_BADGE[player.status as keyof typeof STATUS_BADGE].color
            }`}
          >
            {STATUS_BADGE[player.status as keyof typeof STATUS_BADGE].label}
          </span>
        )}

        {/* Turn timer */}
        {isCurrentTurn && (
          <div className="mt-1">
            <div className="w-full bg-gray-700 rounded-full h-1">
              <div
                className={`h-1 rounded-full transition-all duration-1000 ${
                  timeLeft <= 10 ? 'bg-red-500' : 'bg-green-400'
                }`}
                style={{ width: `${(timeLeft / 30) * 100}%` }}
              />
            </div>
            <span
              className={`text-[10px] font-bold ${
                timeLeft <= 10 ? 'timer-urgent' : 'text-gray-300'
              }`}
            >
              {timeLeft}s
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
