// src/state/lastAction.ts
import { create } from "zustand";

type InverseFn = () => Promise<void> | void;

type LastAction = {
  message: string;
  undo: InverseFn;
  // optional: redo: InverseFn;
};

type State = {
  lastAction: LastAction | null;
  setLastAction: (a: LastAction) => void;
  clearLastAction: () => void;
};

export const useLastAction = create<State>((set) => ({
  lastAction: null,
  setLastAction: (a) => set({ lastAction: a }),
  clearLastAction: () => set({ lastAction: null }),
}));
