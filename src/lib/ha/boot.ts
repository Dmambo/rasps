import { haSocket } from "./socket";
import { useHaDataStore } from "./dataStore";
import { confirmToggle } from "./services";
import type {
  AreaRegistryEntry,
  DeviceRegistryEntry,
  EntityRegistryEntry,
  HassState,
  StateChangedEventData,
} from "./types";

let unsubscribers: Array<() => void> = [];

async function refetchAreas(): Promise<void> {
  const areas = await haSocket.send<AreaRegistryEntry[]>({ type: "config/area_registry/list" });
  useHaDataStore.getState().setAreas(areas);
}

async function refetchDevices(): Promise<void> {
  const devices = await haSocket.send<DeviceRegistryEntry[]>({
    type: "config/device_registry/list",
  });
  useHaDataStore.getState().setDevices(devices);
}

async function refetchEntities(): Promise<void> {
  const entities = await haSocket.send<EntityRegistryEntry[]>({
    type: "config/entity_registry/list",
  });
  useHaDataStore.getState().setEntities(entities);
}

/**
 * The boot sequence from Part 4, in the order it specifies: registries before
 * states (or tiles render roomless and routeless), then subscriptions last.
 * Wired to `haSocket.onAuthenticated`, so this also runs after every
 * reconnect — Part 3's "on reconnect: full resync, don't trust cache" falls
 * out for free since every setter below replaces its slice of the store
 * rather than merging into it.
 */
export async function bootstrap(): Promise<void> {
  const store = useHaDataStore.getState();
  store.setBootStatus("booting");
  unsubscribers = []; // subscriptions from a prior connection died with that socket

  try {
    // 1-3
    const [areas, devices, entities] = await Promise.all([
      haSocket.send<AreaRegistryEntry[]>({ type: "config/area_registry/list" }),
      haSocket.send<DeviceRegistryEntry[]>({ type: "config/device_registry/list" }),
      haSocket.send<EntityRegistryEntry[]>({ type: "config/entity_registry/list" }),
    ]);
    store.setAreas(areas);
    store.setDevices(devices);
    store.setEntities(entities);

    // 4
    const states = await haSocket.send<HassState[]>({ type: "get_states" });
    store.setStates(states);

    // 5-8
    unsubscribers.push(
      await haSocket.subscribeEvents("state_changed", (event) => {
        const data = event as StateChangedEventData;
        confirmToggle(data.entity_id); // a real update beat any pending optimistic rollback
        if (data.new_state) useHaDataStore.getState().upsertState(data.new_state);
        else useHaDataStore.getState().removeState(data.entity_id);
      }),
    );
    unsubscribers.push(
      await haSocket.subscribeEvents("device_registry_updated", () => {
        void refetchDevices();
      }),
    );
    unsubscribers.push(
      await haSocket.subscribeEvents("entity_registry_updated", () => {
        void refetchEntities();
      }),
    );
    unsubscribers.push(
      await haSocket.subscribeEvents("area_registry_updated", () => {
        void refetchAreas();
      }),
    );

    store.setBootStatus("ready");
  } catch (error) {
    store.setBootStatus("error", error instanceof Error ? error.message : "Failed to load your home");
  }
}

/** Called on sign-out — drops subscriptions and clears the store. */
export function stopBoot(): void {
  unsubscribers = [];
  useHaDataStore.getState().reset();
}
