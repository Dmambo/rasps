import { create } from "zustand";

interface ToastState {
  message: string | null;
  showToast: (message: string) => void;
}

let clearTimer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  showToast: (message) => {
    if (clearTimer) clearTimeout(clearTimer);
    set({ message });
    clearTimer = setTimeout(() => set({ message: null }), 3000);
  },
}));

export function showToast(message: string): void {
  useToastStore.getState().showToast(message);
}
