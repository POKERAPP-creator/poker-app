import { Card, PlayerState, Winner } from '../types';

// pokersolver: rank+suit notation (Ah, Kd, Ts, 2c)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { Hand } = require('pokersolver') as {
  Hand: {
    solve: (cards: string[]) => SolverHand;
    winners: (hands: SolverHand[]) => SolverHand[];
  };
};

interface SolverHand {
  name: string;
  descr: string;
  cards: unknown[];
  playerId?: string;
  playerName?: string;
  holeCards?: Card[];
}

function toSolverCard(card: Card): string {
  return `${card.rank}${card.suit}`;
}

export function evaluateHands(
  players: PlayerState[],
  communityCards: Card[],
  pot: number
): Winner[] {
  const activePlayers = players.filter(
    (p) => p.status !== 'folded' && p.status !== 'sitting-out' && p.holeCards.length === 2
  );

  if (activePlayers.length === 0) return [];

  if (activePlayers.length === 1) {
    return [
      {
        playerId: activePlayers[0].id,
        playerName: activePlayers[0].name,
        amount: pot,
        handDescription: 'Todos los rivales se retiraron',
        holeCards: activePlayers[0].holeCards,
      },
    ];
  }

  const communityStr = communityCards.map(toSolverCard);

  const hands: SolverHand[] = activePlayers.map((player) => {
    const holeStr = player.holeCards.map(toSolverCard);
    const hand = Hand.solve([...holeStr, ...communityStr]);
    hand.playerId = player.id;
    hand.playerName = player.name;
    hand.holeCards = player.holeCards;
    return hand;
  });

  const winningHands = Hand.winners(hands);
  const splitAmount = Math.floor(pot / winningHands.length);
  const remainder = pot - splitAmount * winningHands.length;

  return winningHands.map((hand, idx) => ({
    playerId: hand.playerId!,
    playerName: hand.playerName!,
    amount: splitAmount + (idx === 0 ? remainder : 0),
    handDescription: hand.descr || hand.name,
    holeCards: hand.holeCards!,
  }));
}
