import { Room } from './Room';
import { GameState, RoomInfo } from '../types';

export class RoomManager {
  private rooms: Map<string, Room> = new Map();
  private onUpdate: (roomId: string, state: GameState) => void;

  constructor(onUpdate: (roomId: string, state: GameState) => void) {
    this.onUpdate = onUpdate;
  }

  createRoom(
    name: string,
    maxPlayers: number,
    smallBlind: number,
    bigBlind: number
  ): Room {
    const room = new Room(
      { name, maxPlayers, smallBlind, bigBlind, startingChips: 1000 },
      this.onUpdate
    );
    this.rooms.set(room.id, room);
    return room;
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  getRoomList(): RoomInfo[] {
    return Array.from(this.rooms.values()).map((r) => r.getRoomInfo());
  }

  deleteRoom(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.destroy();
      this.rooms.delete(roomId);
    }
  }

  findPlayerRoom(playerId: string): Room | undefined {
    return Array.from(this.rooms.values()).find((r) => r.hasPlayer(playerId));
  }

  cleanEmptyRooms(): void {
    for (const [id, room] of this.rooms) {
      if (room.isEmpty()) {
        room.destroy();
        this.rooms.delete(id);
      }
    }
  }
}
