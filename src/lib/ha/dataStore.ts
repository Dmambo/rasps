import { create } from "zustand";

import type { AreaRegistryEntry, DeviceRegistryEntry, EntityRegistryEntry, HassState } from "./types";

export type BootStatus = "idle" | "booting" | "ready" | "error";

interface HaDataState {
  areas: Record<string, AreaRegistryEntry>;
  devices: Record<string, DeviceRegistryEntry>;
  entities: Record<string, EntityRegistryEntry>;
  states: Record<string, HassState>;
  bootStatus: BootStatus;
  bootError: string | null;

  setAreas: (areas: AreaRegistryEntry[]) => void;
  setDevices: (devices: DeviceRegistryEntry[]) => void;
  setEntities: (entities: EntityRegistryEntry[]) => void;
  setStates: (states: HassState[]) => void;
  upsertState: (state: HassState) => void;
  removeState: (entityId: string) => void;
  setBootStatus: (status: BootStatus, error?: string | null) => void;
  /** Called on sign-out and before a post-reconnect resync — Part 3: never trust cache. */
  reset: () => void;
}

function byId<T, K extends keyof T>(items: T[], key: K): Record<string, T> {
  const out: Record<string, T> = {};
  for (const item of items) out[String(item[key])] = item;
  return out;
}

export const useHaDataStore = create<HaDataState>((set) => ({
  areas: {},
  devices: {},
  entities: {},
  states: {},
  bootStatus: "idle",
  bootError: null,

  setAreas: (areas) => set({ areas: byId(areas, "area_id") }),
  setDevices: (devices) => set({ devices: byId(devices, "id") }),
  setEntities: (entities) => set({ entities: byId(entities, "entity_id") }),
  setStates: (states) => set({ states: byId(states, "entity_id") }),

  upsertState: (state) =>
    set((prev) => ({ states: { ...prev.states, [state.entity_id]: state } })),

  removeState: (entityId) =>
    set((prev) => {
      const next = { ...prev.states };
      delete next[entityId];
      return { states: next };
    }),

  setBootStatus: (bootStatus, bootError = null) => set({ bootStatus, bootError }),

  reset: () =>
    set({ areas: {}, devices: {}, entities: {}, states: {}, bootStatus: "idle", bootError: null }),
}));
