import { create } from 'zustand';
import { Card, GameState, RoomState } from '@shared/types';

type AppPhase = 'entry' | 'lobby' | 'game' | 'finished';

interface SelectRequest {
  action: 'pass' | 'discard';
  count: number;
}

export interface ToastItem {
  id: number;
  text: string;
}

interface GameStore {
  phase: AppPhase;
  playerId: string | null;
  playerName: string;
  roomState: RoomState | null;
  gameState: GameState | null;
  selectedCards: Card[];
  selectRequest: SelectRequest | null;
  error: string | null;
  notification: string | null;
  toastMessages: ToastItem[];
  _toastCounter: number;

  setPhase: (p: AppPhase) => void;
  setPlayerId: (id: string) => void;
  setPlayerName: (name: string) => void;
  setRoomState: (r: RoomState) => void;
  setGameState: (g: GameState | null) => void;
  toggleCard: (card: Card) => void;
  clearSelectedCards: () => void;
  setSelectRequest: (r: SelectRequest | null) => void;
  setError: (msg: string | null) => void;
  setNotification: (msg: string | null) => void;
  pushToast: (msg: string) => void;
  shiftToast: () => void;
  reset: () => void;
}

export const useGameStore = create<GameStore>((set) => ({
  phase: 'entry',
  playerId: null,
  playerName: '',
  roomState: null,
  gameState: null,
  selectedCards: [],
  selectRequest: null,
  error: null,
  notification: null,
  toastMessages: [],
  _toastCounter: 0,

  setPhase: (phase) => set({ phase }),
  setPlayerId: (playerId) => set({ playerId }),
  setPlayerName: (playerName) => set({ playerName }),
  setRoomState: (roomState) => set({ roomState }),
  setGameState: (gameState) => set({ gameState }),
  toggleCard: (card) =>
    set((s) => {
      const exists = s.selectedCards.some((c) => c.id === card.id);
      return {
        selectedCards: exists
          ? s.selectedCards.filter((c) => c.id !== card.id)
          : [...s.selectedCards, card],
      };
    }),
  clearSelectedCards: () => set({ selectedCards: [] }),
  setSelectRequest: (selectRequest) => set({ selectRequest }),
  setError: (error) => set({ error }),
  setNotification: (notification) => set({ notification }),
  pushToast: (msg) =>
    set((s) => ({
      _toastCounter: s._toastCounter + 1,
      toastMessages: [...s.toastMessages, { id: s._toastCounter + 1, text: msg }],
    })),
  shiftToast: () =>
    set((s) => ({ toastMessages: s.toastMessages.slice(1) })),
  reset: () =>
    set({
      phase: 'entry',
      playerId: null,
      roomState: null,
      gameState: null,
      selectedCards: [],
      selectRequest: null,
      error: null,
      notification: null,
      toastMessages: [],
      _toastCounter: 0,
    }),
}));
