import { GameState, PlayerState } from '../../types';
import { Player } from '../Player/Player';
import { Card } from '../Card/Card';
import { BettingPanel } from '../BettingPanel/BettingPanel';
import { Chat } from '../Chat/Chat';
import { useGameStore } from '../../store/gameStore';
import { ChatMessage } from '../../types';

// Seat positions around the table as % (top, left) of the container
const SEAT_POSITIONS: { top: string; left: string; transform: string }[] = [
  { top: '78%', left: '50%', transform: 'translate(-50%, -50%)' },   // 0 bottom center
  { top: '68%', left: '22%', transform: 'translate(-50%, -50%)' },   // 1 bottom left
  { top: '40%', left: '4%',  transform: 'translate(-50%, -50%)' },   // 2 left
  { top: '12%', left: '18%', transform: 'translate(-50%, -50%)' },   // 3 top left
  { top: '5%',  left: '38%', transform: 'translate(-50%, -50%)' },   // 4 top center-left
  { top: '5%',  left: '62%', transform: 'translate(-50%, -50%)' },   // 5 top center-right
  { top: '12%', left: '82%', transform: 'translate(-50%, -50%)' },   // 6 top right
  { top: '40%', left: '96%', transform: 'translate(-50%, -50%)' },   // 7 right
  { top: '68%', left: '78%', transform: 'translate(-50%, -50%)' },   // 8 bottom right
];

const PHASE_LABELS: Record<string, string> = {
  waiting: 'Esperando jugadores...',
  preflop: 'Pre-Flop',
  flop: 'Flop',
  turn: 'Turn',
  river: 'River',
  showdown: 'Showdown',
};

interface TableProps {
  gameState: GameState;
  myPlayerId: string;
  playerName: string;
  onAction: (type: string, amount?: number) => void;
  onLeave: () => void;
  onChat: (message: string) => void;
  chatMessages: ChatMessage[];
}

export function Table({
  gameState,
  myPlayerId,
  playerName,
  onAction,
  onLeave,
  onChat,
  chatMessages,
}: TableProps) {
  const myPlayer = gameState.players.find((p) => p.id === myPlayerId);
  const isMyTurn =
    myPlayer != null &&
    gameState.currentPlayerSeatIndex === myPlayer.seatIndex &&
    (gameState.phase === 'preflop' ||
      gameState.phase === 'flop' ||
      gameState.phase === 'turn' ||
      gameState.phase === 'river');

  const winnerIds = gameState.winners.map((w) => w.playerId);

  // Sort players by seat for display
  const seats: (PlayerState | null)[] = Array(9).fill(null);
  for (const p of gameState.players) {
    if (p.seatIndex < 9) seats[p.seatIndex] = p;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden" style={{ background: '#050508' }}>
      {/* Main table area */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Top bar */}
        <div
          className="flex items-center justify-between px-4 py-2 z-10"
          style={{ background: 'rgba(0,0,0,0.7)', borderBottom: '1px solid #1f2937' }}
        >
          <div className="flex items-center gap-4">
            <span className="text-yellow-400 font-black text-lg tracking-wider">♠ PokerApp</span>
            <span
              className="px-2 py-0.5 rounded text-xs font-bold"
              style={{
                background:
                  gameState.phase === 'waiting' ? '#1f2937' : 'rgba(34,197,94,0.2)',
                color: gameState.phase === 'waiting' ? '#6b7280' : '#4ade80',
                border: `1px solid ${gameState.phase === 'waiting' ? '#374151' : '#16a34a'}`,
              }}
            >
              {PHASE_LABELS[gameState.phase]}
            </span>
          </div>
          <div className="flex items-center gap-4">
            {myPlayer && (
              <span className="text-gray-300 text-sm">
                Fichas:{' '}
                <span className="text-yellow-400 font-bold">
                  ${myPlayer.chips.toLocaleString()}
                </span>
              </span>
            )}
            <span className="text-gray-500 text-xs">
              Blinds: ${gameState.smallBlind}/${gameState.bigBlind}
            </span>
            <button
              onClick={onLeave}
              className="text-xs bg-red-900 hover:bg-red-800 text-red-200 px-3 py-1 rounded-lg transition-colors border border-red-700"
            >
              Salir
            </button>
          </div>
        </div>

        {/* Last action notification */}
        {gameState.lastAction && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full text-sm text-gray-200 pointer-events-none"
            style={{ background: 'rgba(0,0,0,0.75)', border: '1px solid #374151' }}>
            <span className="font-semibold text-blue-300">{gameState.lastAction.playerName}</span>{' '}
            {gameState.lastAction.action}
          </div>
        )}

        {/* Table container */}
        <div className="flex-1 relative flex items-center justify-center p-8">
          <div className="relative w-full" style={{ maxWidth: '900px', paddingBottom: '50%' }}>
            {/* Felt oval */}
            <div
              className="poker-table absolute"
              style={{
                top: '10%',
                left: '5%',
                right: '5%',
                bottom: '10%',
                borderRadius: '50%',
              }}
            />

            {/* Center info */}
            <div
              className="absolute flex flex-col items-center justify-center gap-2 z-10"
              style={{ top: '30%', left: '25%', right: '25%', bottom: '30%' }}
            >
              {/* Community cards */}
              <div className="flex gap-2 justify-center">
                {gameState.communityCards.length > 0 ? (
                  gameState.communityCards.map((card, i) => (
                    <Card key={i} card={card} dealDelay={i * 200} />
                  ))
                ) : (
                  gameState.phase !== 'waiting' && (
                    <div className="flex gap-2">
                      {Array(5).fill(null).map((_, i) => (
                        <div
                          key={i}
                          className="w-14 h-20 rounded-md border border-dashed border-gray-600 opacity-30"
                        />
                      ))}
                    </div>
                  )
                )}
              </div>

              {/* Pot */}
              {gameState.pot > 0 && (
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-yellow-400 font-black text-lg drop-shadow-lg">
                    Bote: ${gameState.pot.toLocaleString()}
                  </span>
                </div>
              )}

              {/* Winner display */}
              {gameState.phase === 'showdown' && gameState.winners.length > 0 && (
                <div className="text-center mt-1">
                  {gameState.winners.map((w) => (
                    <div key={w.playerId}>
                      <p className="text-yellow-300 font-black text-base drop-shadow-lg">
                        {w.playerName} gana ${w.amount.toLocaleString()}!
                      </p>
                      <p className="text-green-300 text-xs">{w.handDescription}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Waiting */}
              {gameState.phase === 'waiting' && (
                <p className="text-gray-400 text-sm text-center">
                  {gameState.players.length < 2
                    ? 'Esperando más jugadores...'
                    : 'La partida comenzará pronto...'}
                </p>
              )}
            </div>

            {/* Player seats */}
            {seats.map((player, seatIdx) => {
              if (!player) return null;
              const pos = SEAT_POSITIONS[seatIdx];
              return (
                <div
                  key={player.id}
                  className="absolute z-20"
                  style={{ top: pos.top, left: pos.left, transform: pos.transform }}
                >
                  <Player
                    player={player}
                    isMe={player.id === myPlayerId}
                    isCurrentTurn={gameState.currentPlayerSeatIndex === player.seatIndex}
                    phase={gameState.phase}
                    timeLeft={gameState.timeLeft}
                    winners={winnerIds}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Betting panel */}
        {isMyTurn && myPlayer && (
          <div className="px-4 pb-4 z-10">
            <BettingPanel
              gameState={gameState}
              myPlayer={myPlayer}
              onAction={onAction}
            />
          </div>
        )}
      </div>

      {/* Chat panel */}
      <div
        className="w-64 flex flex-col"
        style={{ borderLeft: '1px solid #1f2937', background: 'rgba(5,5,15,0.95)' }}
      >
        {/* Players list */}
        <div
          className="p-3"
          style={{ borderBottom: '1px solid #1f2937' }}
        >
          <p className="text-gray-500 text-xs uppercase font-bold mb-2">
            Jugadores ({gameState.players.length})
          </p>
          {gameState.players.map((p) => (
            <div key={p.id} className="flex justify-between items-center py-0.5">
              <span
                className="text-xs truncate max-w-[120px]"
                style={{ color: p.id === myPlayerId ? '#93c5fd' : '#9ca3af' }}
              >
                {p.name}{p.id === myPlayerId ? ' (tú)' : ''}
              </span>
              <span className="text-yellow-400 text-xs font-bold">
                ${p.chips.toLocaleString()}
              </span>
            </div>
          ))}
        </div>

        {/* Chat */}
        <div className="flex-1 overflow-hidden">
          <Chat messages={chatMessages} playerName={playerName} onSend={onChat} />
        </div>
      </div>
    </div>
  );
}
