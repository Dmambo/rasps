import { create } from "zustand";

/**
 * "signed_out" -> no session. "connecting" -> first connect attempt.
 * "connected" -> authenticated, live. "reconnecting" -> socket dropped, backing
 * off; per Part 3 the UI shows last-known state marked stale with controls
 * disabled here — never a modal, never a sign-out.
 */
export type ConnectionState = "signed_out" | "connecting" | "connected" | "reconnecting";

interface ConnectionStoreState {
  state: ConnectionState;
  /** WS ping round-trip in ms — Part 0: LATENCY must be measured, not read from HA. */
  rttMs: number | null;
  setState: (state: ConnectionState) => void;
  setRtt: (ms: number) => void;
}

export const useConnectionStore = create<ConnectionStoreState>((set) => ({
  state: "signed_out",
  rttMs: null,
  setState: (state) => set({ state }),
  setRtt: (rttMs) => set({ rttMs }),
}));
