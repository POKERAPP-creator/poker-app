export type Suit = 'h' | 'd' | 'c' | 's';
export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'T' | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  rank: Rank;
  suit: Suit;
}

export type PlayerStatus = 'active' | 'folded' | 'all-in' | 'sitting-out';

export interface PlayerState {
  id: string;
  name: string;
  chips: number;
  bet: number;
  totalBetThisHand: number;
  holeCards: Card[];
  status: PlayerStatus;
  seatIndex: number;
  isDealer: boolean;
  isSmallBlind: boolean;
  isBigBlind: boolean;
  handDescription?: string;
}

export type GamePhase = 'waiting' | 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

export interface GameState {
  roomId: string;
  phase: GamePhase;
  players: PlayerState[];
  communityCards: Card[];
  pot: number;
  currentBet: number;
  minRaise: number;
  currentPlayerSeatIndex: number;
  dealerSeatIndex: number;
  smallBlind: number;
  bigBlind: number;
  winners: Winner[];
  lastAction?: { playerName: string; action: string };
  timeLeft: number;
}

export interface Winner {
  playerId: string;
  playerName: string;
  amount: number;
  handDescription: string;
  holeCards: Card[];
}

export interface RoomInfo {
  id: string;
  name: string;
  playerCount: number;
  maxPlayers: number;
  smallBlind: number;
  bigBlind: number;
  phase: GamePhase;
}

export type ActionType = 'fold' | 'check' | 'call' | 'raise' | 'all-in';

export interface ChatMessage {
  playerName: string;
  message: string;
  timestamp: number;
}
