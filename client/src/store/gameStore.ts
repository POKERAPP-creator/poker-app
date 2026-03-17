import { create } from 'zustand';
import { GameState, RoomInfo, ChatMessage } from '../types';

interface GameStore {
  gameState: GameState | null;
  roomList: RoomInfo[];
  currentRoomId: string | null;
  chatMessages: ChatMessage[];
  error: string | null;
  setGameState: (state: GameState) => void;
  setRoomList: (rooms: RoomInfo[]) => void;
  setCurrentRoom: (roomId: string | null) => void;
  addChatMessage: (msg: ChatMessage) => void;
  setError: (err: string | null) => void;
  reset: () => void;
}

export const useGameStore = create<GameStore>((set) => ({
  gameState: null,
  roomList: [],
  currentRoomId: null,
  chatMessages: [],
  error: null,

  setGameState: (state) => set({ gameState: state }),
  setRoomList: (rooms) => set({ roomList: rooms }),
  setCurrentRoom: (roomId) => set({ currentRoomId: roomId }),
  addChatMessage: (msg) =>
    set((s) => ({ chatMessages: [...s.chatMessages.slice(-100), msg] })),
  setError: (err) => set({ error: err }),
  reset: () =>
    set({ gameState: null, currentRoomId: null, chatMessages: [], error: null }),
}));
