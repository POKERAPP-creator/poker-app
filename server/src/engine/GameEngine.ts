import { Deck } from './Deck';
import { evaluateHands } from './HandEvaluator';
import { GameState, PlayerState, PlayerAction, Card } from '../types';

interface GameEngineConfig {
  roomId: string;
  smallBlind: number;
  bigBlind: number;
  maxPlayers: number;
  onStateChange: (state: GameState) => void;
}

export class GameEngine {
  private config: GameEngineConfig;
  private state: GameState;
  private deck: Deck | null = null;
  private turnTimer: NodeJS.Timeout | null = null;
  private nextHandTimer: NodeJS.Timeout | null = null;
  private needToAct: Set<number> = new Set();

  constructor(config: GameEngineConfig) {
    this.config = config;
    this.state = this.createInitialState();
  }

  private createInitialState(): GameState {
    return {
      roomId: this.config.roomId,
      phase: 'waiting',
      players: [],
      communityCards: [],
      pot: 0,
      currentBet: 0,
      minRaise: this.config.bigBlind,
      currentPlayerSeatIndex: -1,
      dealerSeatIndex: -1,
      smallBlind: this.config.smallBlind,
      bigBlind: this.config.bigBlind,
      winners: [],
      timeLeft: 30,
    };
  }

  getState(): GameState {
    return { ...this.state, players: this.state.players.map((p) => ({ ...p })) };
  }

  addPlayer(id: string, name: string, chips: number, seatIndex: number): void {
    const player: PlayerState = {
      id,
      name,
      chips,
      bet: 0,
      totalBetThisHand: 0,
      holeCards: [],
      status: 'sitting-out',
      seatIndex,
      isDealer: false,
      isSmallBlind: false,
      isBigBlind: false,
    };
    this.state.players.push(player);
    this.state.players.sort((a, b) => a.seatIndex - b.seatIndex);
    this.broadcast();
    this.tryStartGame();
  }

  removePlayer(id: string): void {
    const player = this.state.players.find((p) => p.id === id);
    if (!player) return;

    if (this.state.phase !== 'waiting' && this.state.phase !== 'showdown') {
      if (this.state.currentPlayerSeatIndex === player.seatIndex) {
        this.handleFold(player);
        this.needToAct.delete(player.seatIndex);
        if (this.isRoundComplete()) {
          this.nextPhase();
        } else {
          this.advanceTurn();
        }
        return;
      }
      player.status = 'folded';
      this.needToAct.delete(player.seatIndex);
    } else {
      this.state.players = this.state.players.filter((p) => p.id !== id);
    }
    this.broadcast();
  }

  processAction(playerId: string, action: PlayerAction): boolean {
    const player = this.state.players.find((p) => p.id === playerId);
    if (!player) return false;
    if (this.state.phase === 'waiting' || this.state.phase === 'showdown') return false;
    if (this.state.currentPlayerSeatIndex !== player.seatIndex) return false;
    if (player.status !== 'active') return false;

    this.clearTurnTimer();

    switch (action.type) {
      case 'fold':
        this.handleFold(player);
        break;
      case 'check':
        this.handleCheck(player);
        break;
      case 'call':
        this.handleCall(player);
        break;
      case 'raise':
        this.handleRaise(player, action.amount ?? 0);
        break;
      case 'all-in':
        this.handleAllIn(player);
        break;
      default:
        return false;
    }

    this.state.lastAction = {
      playerName: player.name,
      action: this.actionString(action),
    };

    if (this.isRoundComplete()) {
      this.nextPhase();
    } else {
      this.advanceTurn();
    }

    return true;
  }

  private handleFold(player: PlayerState): void {
    player.status = 'folded';
    this.needToAct.delete(player.seatIndex);
  }

  private handleCheck(player: PlayerState): void {
    this.needToAct.delete(player.seatIndex);
    this.broadcast();
  }

  private handleCall(player: PlayerState): void {
    const callAmt = Math.min(this.state.currentBet - player.bet, player.chips);
    player.chips -= callAmt;
    player.bet += callAmt;
    player.totalBetThisHand += callAmt;
    this.state.pot += callAmt;
    if (player.chips === 0) player.status = 'all-in';
    this.needToAct.delete(player.seatIndex);
  }

  private handleRaise(player: PlayerState, raiseToTotal: number): void {
    const actualTotal = Math.min(raiseToTotal, player.bet + player.chips);
    const addAmount = actualTotal - player.bet;
    player.chips -= addAmount;
    player.bet = actualTotal;
    player.totalBetThisHand += addAmount;
    this.state.pot += addAmount;
    if (player.chips === 0) player.status = 'all-in';

    const prevBet = this.state.currentBet;
    this.state.currentBet = actualTotal;
    this.state.minRaise = actualTotal + (actualTotal - prevBet);

    this.needToAct = new Set(
      this.state.players
        .filter((p) => p.status === 'active' && p.seatIndex !== player.seatIndex)
        .map((p) => p.seatIndex)
    );
  }

  private handleAllIn(player: PlayerState): void {
    const allInAmt = player.chips;
    const newTotal = player.bet + allInAmt;

    if (newTotal > this.state.currentBet) {
      const prevBet = this.state.currentBet;
      this.state.currentBet = newTotal;
      this.state.minRaise = newTotal + (newTotal - prevBet);
      this.needToAct = new Set(
        this.state.players
          .filter((p) => p.status === 'active' && p.seatIndex !== player.seatIndex)
          .map((p) => p.seatIndex)
      );
    } else {
      this.needToAct.delete(player.seatIndex);
    }

    this.state.pot += allInAmt;
    player.bet = newTotal;
    player.totalBetThisHand += allInAmt;
    player.chips = 0;
    player.status = 'all-in';
  }

  private actionString(action: PlayerAction): string {
    switch (action.type) {
      case 'fold': return 'se retiró';
      case 'check': return 'pasó';
      case 'call': return 'igualó';
      case 'raise': return `subió a ${action.amount}`;
      case 'all-in': return 'fue all-in';
      default: return action.type;
    }
  }

  private isRoundComplete(): boolean {
    const activePlayers = this.state.players.filter((p) => p.status !== 'folded' && p.status !== 'sitting-out');
    if (activePlayers.length <= 1) return true;
    return this.needToAct.size === 0;
  }

  private advanceTurn(): void {
    const sorted = [...this.state.players].sort((a, b) => a.seatIndex - b.seatIndex);
    const cur = this.state.currentPlayerSeatIndex;

    const ordered = [
      ...sorted.filter((p) => p.seatIndex > cur),
      ...sorted.filter((p) => p.seatIndex <= cur),
    ];

    let nextSeat = -1;
    for (const p of ordered) {
      if (this.needToAct.has(p.seatIndex) && p.status === 'active') {
        nextSeat = p.seatIndex;
        break;
      }
    }

    if (nextSeat === -1) {
      this.nextPhase();
      return;
    }

    this.state.currentPlayerSeatIndex = nextSeat;
    this.broadcast();
    this.startTurnTimer();
  }

  private nextPhase(): void {
    this.clearTurnTimer();
    this.collectBets();

    const alive = this.state.players.filter(
      (p) => p.status === 'active' || p.status === 'all-in'
    );

    if (alive.length <= 1) {
      this.startShowdown();
      return;
    }

    switch (this.state.phase) {
      case 'preflop': this.startFlop(); break;
      case 'flop': this.startTurnPhase(); break;
      case 'turn': this.startRiver(); break;
      case 'river': this.startShowdown(); break;
      default: break;
    }
  }

  private collectBets(): void {
    for (const p of this.state.players) p.bet = 0;
    this.state.currentBet = 0;
    this.state.minRaise = this.config.bigBlind;
  }

  private dealCommunity(count: number): Card[] {
    return Array.from({ length: count }, () => this.deck!.deal());
  }

  private startFlop(): void {
    this.state.phase = 'flop';
    this.state.communityCards = this.dealCommunity(3);
    this.startBettingRound();
  }

  private startTurnPhase(): void {
    this.state.phase = 'turn';
    this.state.communityCards.push(this.deck!.deal());
    this.startBettingRound();
  }

  private startRiver(): void {
    this.state.phase = 'river';
    this.state.communityCards.push(this.deck!.deal());
    this.startBettingRound();
  }

  private startShowdown(): void {
    this.state.phase = 'showdown';
    this.state.winners = evaluateHands(this.state.players, this.state.communityCards, this.state.pot);

    for (const winner of this.state.winners) {
      const p = this.state.players.find((pl) => pl.id === winner.playerId);
      if (p) {
        p.chips += winner.amount;
        p.handDescription = winner.handDescription;
      }
    }

    this.state.pot = 0;
    this.broadcast();

    this.nextHandTimer = setTimeout(() => this.prepareNextHand(), 6000);
  }

  private prepareNextHand(): void {
    this.state.players = this.state.players.filter((p) => p.chips > 0);

    for (const p of this.state.players) {
      p.holeCards = [];
      p.bet = 0;
      p.totalBetThisHand = 0;
      p.status = 'active';
      p.isDealer = false;
      p.isSmallBlind = false;
      p.isBigBlind = false;
      p.handDescription = undefined;
    }

    this.state.winners = [];
    this.state.phase = 'waiting';
    this.state.communityCards = [];
    this.state.pot = 0;
    this.state.lastAction = undefined;
    this.broadcast();
    this.tryStartGame();
  }

  private tryStartGame(): void {
    const withChips = this.state.players.filter((p) => p.chips > 0);
    if (withChips.length >= 2 && this.state.phase === 'waiting') {
      for (const p of this.state.players) {
        if (p.chips > 0) p.status = 'active';
      }
      this.startHand();
    }
  }

  private startHand(): void {
    this.deck = new Deck();
    this.state.communityCards = [];
    this.state.winners = [];
    this.state.pot = 0;
    this.state.lastAction = undefined;

    const active = this.state.players.filter((p) => p.status === 'active');

    for (const p of active) {
      p.holeCards = [];
      p.bet = 0;
      p.totalBetThisHand = 0;
      p.isDealer = false;
      p.isSmallBlind = false;
      p.isBigBlind = false;
      p.handDescription = undefined;
    }

    if (this.state.dealerSeatIndex === -1) {
      this.state.dealerSeatIndex = active[0].seatIndex;
    } else {
      const di = active.findIndex((p) => p.seatIndex === this.state.dealerSeatIndex);
      const next = di === -1 ? 0 : (di + 1) % active.length;
      this.state.dealerSeatIndex = active[next].seatIndex;
    }

    const di = active.findIndex((p) => p.seatIndex === this.state.dealerSeatIndex);
    const sbIdx = (di + 1) % active.length;
    const bbIdx = (di + 2) % active.length;
    const utgIdx = (di + 3) % active.length;

    active[di].isDealer = true;
    active[sbIdx].isSmallBlind = true;
    active[bbIdx].isBigBlind = true;

    for (const p of active) p.holeCards = this.deck.dealMany(2);

    const sb = active[sbIdx];
    const sbAmt = Math.min(this.config.smallBlind, sb.chips);
    sb.chips -= sbAmt;
    sb.bet = sbAmt;
    sb.totalBetThisHand = sbAmt;
    this.state.pot += sbAmt;
    if (sb.chips === 0) sb.status = 'all-in';

    const bb = active[bbIdx];
    const bbAmt = Math.min(this.config.bigBlind, bb.chips);
    bb.chips -= bbAmt;
    bb.bet = bbAmt;
    bb.totalBetThisHand = bbAmt;
    this.state.pot += bbAmt;
    if (bb.chips === 0) bb.status = 'all-in';

    this.state.currentBet = bbAmt;
    this.state.minRaise = bbAmt * 2;
    this.state.phase = 'preflop';

    this.needToAct = new Set(active.map((p) => p.seatIndex));
    this.state.currentPlayerSeatIndex = active[utgIdx].seatIndex;

    this.broadcast();
    this.startTurnTimer();
  }

  private startBettingRound(): void {
    const active = this.state.players.filter((p) => p.status === 'active');
    if (active.length === 0) {
      this.nextPhase();
      return;
    }

    this.needToAct = new Set(active.map((p) => p.seatIndex));
    this.state.currentBet = 0;
    this.state.minRaise = this.config.bigBlind;

    const sorted = [...this.state.players]
      .filter((p) => p.status === 'active' || p.status === 'all-in')
      .sort((a, b) => a.seatIndex - b.seatIndex);

    const dealer = this.state.dealerSeatIndex;
    const first =
      sorted.find((p) => p.seatIndex > dealer && p.status === 'active') ||
      sorted.find((p) => p.status === 'active');

    if (!first) {
      this.nextPhase();
      return;
    }

    this.state.currentPlayerSeatIndex = first.seatIndex;
    this.broadcast();
    this.startTurnTimer();
  }

  private startTurnTimer(): void {
    this.clearTurnTimer();
    this.state.timeLeft = 30;

    const tick = () => {
      this.state.timeLeft = Math.max(0, this.state.timeLeft - 1);
      this.broadcast();
      if (this.state.timeLeft <= 0) {
        const cur = this.state.players.find(
          (p) => p.seatIndex === this.state.currentPlayerSeatIndex
        );
        if (cur) this.processAction(cur.id, { type: 'fold' });
        return;
      }
      this.turnTimer = setTimeout(tick, 1000);
    };

    this.turnTimer = setTimeout(tick, 1000);
  }

  private clearTurnTimer(): void {
    if (this.turnTimer) {
      clearTimeout(this.turnTimer);
      this.turnTimer = null;
    }
  }

  private broadcast(): void {
    this.config.onStateChange(this.getState());
  }

  destroy(): void {
    this.clearTurnTimer();
    if (this.nextHandTimer) clearTimeout(this.nextHandTimer);
  }
}
