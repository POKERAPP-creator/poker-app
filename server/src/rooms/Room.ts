import { v4 as uuidv4 } from 'uuid';
import { GameEngine } from '../engine/GameEngine';
import { GameState, RoomInfo, PlayerAction } from '../types';

interface RoomConfig {
  name: string;
  maxPlayers: number;
  smallBlind: number;
  bigBlind: number;
  startingChips: number;
}

export class Room {
  public id: string;
  public name: string;
  public maxPlayers: number;
  public smallBlind: number;
  public bigBlind: number;
  public startingChips: number;

  private engine: GameEngine;
  private onUpdate: (roomId: string, state: GameState) => void;
  private playerSocketMap: Map<string, string> = new Map();

  constructor(config: RoomConfig, onUpdate: (roomId: string, state: GameState) => void) {
    this.id = uuidv4();
    this.name = config.name;
    this.maxPlayers = config.maxPlayers;
    this.smallBlind = config.smallBlind;
    this.bigBlind = config.bigBlind;
    this.startingChips = config.startingChips;
    this.onUpdate = onUpdate;

    this.engine = new GameEngine({
      roomId: this.id,
      smallBlind: this.smallBlind,
      bigBlind: this.bigBlind,
      maxPlayers: this.maxPlayers,
      onStateChange: (state) => this.onUpdate(this.id, state),
    });
  }

  addPlayer(playerId: string, playerName: string, socketId: string): number | null {
    const state = this.engine.getState();
    const usedSeats = new Set(state.players.map((p) => p.seatIndex));
    let seat = -1;
    for (let i = 0; i < this.maxPlayers; i++) {
      if (!usedSeats.has(i)) {
        seat = i;
        break;
      }
    }
    if (seat === -1) return null;
    this.playerSocketMap.set(playerId, socketId);
    this.engine.addPlayer(playerId, playerName, this.startingChips, seat);
    return seat;
  }

  removePlayer(playerId: string): void {
    this.playerSocketMap.delete(playerId);
    this.engine.removePlayer(playerId);
  }

  handleAction(playerId: string, action: PlayerAction): boolean {
    return this.engine.processAction(playerId, action);
  }

  getState(): GameState {
    return this.engine.getState();
  }

  getRoomInfo(): RoomInfo {
    const state = this.engine.getState();
    return {
      id: this.id,
      name: this.name,
      playerCount: state.players.length,
      maxPlayers: this.maxPlayers,
      smallBlind: this.smallBlind,
      bigBlind: this.bigBlind,
      phase: state.phase,
    };
  }

  hasPlayer(playerId: string): boolean {
    return this.playerSocketMap.has(playerId);
  }

  isFull(): boolean {
    return this.engine.getState().players.length >= this.maxPlayers;
  }

  isEmpty(): boolean {
    return this.engine.getState().players.length === 0;
  }

  destroy(): void {
    this.engine.destroy();
  }
}
