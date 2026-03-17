import { create } from 'zustand';

interface UserStore {
  playerId: string;
  playerName: string;
  setPlayerName: (name: string) => void;
  setPlayerId: (id: string) => void;
}

export const useUserStore = create<UserStore>((set) => ({
  playerId: '',
  playerName: '',
  setPlayerName: (name) => set({ playerName: name }),
  setPlayerId: (id) => set({ playerId: id }),
}));
