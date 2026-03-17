import { useState } from 'react';
import { PlayerState, GameState } from '../../types';

interface BettingPanelProps {
  gameState: GameState;
  myPlayer: PlayerState;
  onAction: (type: string, amount?: number) => void;
}

export function BettingPanel({ gameState, myPlayer, onAction }: BettingPanelProps) {
  const { currentBet, minRaise, bigBlind } = gameState;
  const callAmount = Math.min(currentBet - myPlayer.bet, myPlayer.chips);
  const canCheck = currentBet === myPlayer.bet;
  const canCall = !canCheck && callAmount > 0;
  const maxRaise = myPlayer.chips + myPlayer.bet;
  const minRaiseAmt = Math.min(
    Math.max(minRaise, currentBet + bigBlind),
    maxRaise
  );
  const canRaise = myPlayer.chips > callAmount;

  const [raiseAmount, setRaiseAmount] = useState(minRaiseAmt);

  const handleRaise = () => {
    onAction('raise', raiseAmount);
  };

  const handleAllIn = () => {
    onAction('all-in');
  };

  return (
    <div
      className="flex flex-col gap-2 p-3 rounded-xl"
      style={{
        background: 'linear-gradient(135deg, rgba(0,0,0,0.85), rgba(15,15,30,0.95))',
        border: '1px solid #374151',
        backdropFilter: 'blur(10px)',
      }}
    >
      {/* Raise slider */}
      {canRaise && (
        <div className="flex items-center gap-3">
          <span className="text-gray-400 text-xs w-12 text-right">Subida:</span>
          <input
            type="range"
            min={minRaiseAmt}
            max={maxRaise}
            step={bigBlind}
            value={raiseAmount}
            onChange={(e) => setRaiseAmount(Number(e.target.value))}
            className="flex-1 accent-yellow-400 cursor-pointer"
          />
          <div className="flex gap-1">
            {[0.25, 0.5, 0.75, 1].map((frac) => {
              const amt = Math.min(
                Math.max(Math.floor((myPlayer.chips * frac + myPlayer.bet) / bigBlind) * bigBlind, minRaiseAmt),
                maxRaise
              );
              return (
                <button
                  key={frac}
                  onClick={() => setRaiseAmount(amt)}
                  className="text-[10px] bg-gray-700 hover:bg-gray-600 text-gray-300 px-1.5 py-0.5 rounded transition-colors"
                >
                  {frac === 1 ? 'Max' : `${frac * 100}%`}
                </button>
              );
            })}
          </div>
          <span className="text-yellow-400 font-bold text-sm w-16 text-right">
            ${raiseAmount.toLocaleString()}
          </span>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-2 justify-center">
        <button
          onClick={() => onAction('fold')}
          className="px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-150 active:scale-95"
          style={{
            background: 'linear-gradient(135deg, #7f1d1d, #991b1b)',
            border: '1px solid #dc2626',
            color: '#fca5a5',
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.background = 'linear-gradient(135deg, #991b1b, #b91c1c)')
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.background = 'linear-gradient(135deg, #7f1d1d, #991b1b)')
          }
        >
          RETIRARSE
        </button>

        {canCheck ? (
          <button
            onClick={() => onAction('check')}
            className="px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-150 active:scale-95"
            style={{
              background: 'linear-gradient(135deg, #1e3a5f, #1d4ed8)',
              border: '1px solid #3b82f6',
              color: '#bfdbfe',
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.background = 'linear-gradient(135deg, #1d4ed8, #2563eb)')
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = 'linear-gradient(135deg, #1e3a5f, #1d4ed8)')
            }
          >
            PASAR
          </button>
        ) : canCall ? (
          <button
            onClick={() => onAction('call')}
            className="px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-150 active:scale-95"
            style={{
              background: 'linear-gradient(135deg, #1e3a5f, #1d4ed8)',
              border: '1px solid #3b82f6',
              color: '#bfdbfe',
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.background = 'linear-gradient(135deg, #1d4ed8, #2563eb)')
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = 'linear-gradient(135deg, #1e3a5f, #1d4ed8)')
            }
          >
            IGUALAR ${callAmount.toLocaleString()}
          </button>
        ) : null}

        {canRaise && (
          <button
            onClick={handleRaise}
            className="px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-150 active:scale-95"
            style={{
              background: 'linear-gradient(135deg, #713f12, #92400e)',
              border: '1px solid #f59e0b',
              color: '#fde68a',
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.background = 'linear-gradient(135deg, #92400e, #b45309)')
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = 'linear-gradient(135deg, #713f12, #92400e)')
            }
          >
            SUBIR a ${raiseAmount.toLocaleString()}
          </button>
        )}

        <button
          onClick={handleAllIn}
          className="px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-150 active:scale-95"
          style={{
            background: 'linear-gradient(135deg, #4a044e, #701a75)',
            border: '1px solid #d946ef',
            color: '#f0abfc',
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.background = 'linear-gradient(135deg, #701a75, #86198f)')
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.background = 'linear-gradient(135deg, #4a044e, #701a75)')
          }
        >
          ALL IN ${myPlayer.chips.toLocaleString()}
        </button>
      </div>
    </div>
  );
}
