import { haSocket } from "./socket";
import { useHaDataStore } from "./dataStore";
import { showToast } from "@/lib/ui/toast";
import type { Route } from "./route";
import type { HassState } from "./types";

const ROLLBACK_MS = 3000;

const pendingToggles = new Map<string, ReturnType<typeof setTimeout>>();

/** Called from boot.ts's state_changed handler: a real event beat the rollback timer. */
export function confirmToggle(entityId: string): void {
  const timer = pendingToggles.get(entityId);
  if (timer) {
    clearTimeout(timer);
    pendingToggles.delete(entityId);
  }
}

function revert(entityId: string, original: HassState): void {
  pendingToggles.delete(entityId);
  useHaDataStore.getState().upsertState(original);
  showToast("Couldn't reach that device — reverted.");
}

/**
 * tap toggle -> call_service(domain, "toggle") per Part 5. Optimistic flip +
 * 3s rollback only applies to cloud-route devices — Zigbee round-trips in
 * ~100ms and doesn't need the pretense, per Part 5's explicit note.
 */
export function toggleEntity(entityId: string, domain: string, route: Route): void {
  const store = useHaDataStore.getState();
  const original = store.states[entityId];
  if (!original) return;

  if (route === "cloud") {
    confirmToggle(entityId); // supersede any earlier pending rollback for this entity
    const optimistic: HassState = { ...original, state: original.state === "on" ? "off" : "on" };
    store.upsertState(optimistic);
    const timer = setTimeout(() => revert(entityId, original), ROLLBACK_MS);
    pendingToggles.set(entityId, timer);
  }

  void haSocket
    .send({ type: "call_service", domain, service: "toggle", target: { entity_id: entityId } })
    .catch(() => {
      if (route === "cloud") revert(entityId, original);
    });
}
