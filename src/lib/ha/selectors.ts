import type { AreaRegistryEntry, DeviceRegistryEntry, EntityRegistryEntry, HassState } from "./types";
import { deriveRoute, type Route } from "./route";

export const DASHBOARD_DOMAINS = new Set([
  "light",
  "switch",
  "binary_sensor",
  "sensor",
  "fan",
  "climate",
  "cover",
  "lock",
]);

export function domainOf(entityId: string): string {
  return entityId.split(".")[0];
}

/** Entity's own area wins over the device's — getting this backwards puts devices in the wrong room. */
export function resolveAreaId(
  entity: EntityRegistryEntry,
  device: DeviceRegistryEntry | undefined,
): string | null {
  return entity.area_id ?? device?.area_id ?? null;
}

/**
 * ZHA exposes signal strength as a sibling diagnostic entity on the same
 * device (e.g. a "...RSSI" or "...LQI" sensor), not as an attribute of the
 * entity itself — Part 0. This is a best-effort match on entity_id/unit since
 * there's no stable, documented way to identify "the" signal sensor for a
 * device; verify against a real ZHA setup before trusting it further.
 */
export function findDbmForDevice(
  deviceId: string | null,
  entities: EntityRegistryEntry[],
  states: Record<string, HassState>,
): number | null {
  if (!deviceId) return null;
  for (const candidate of entities) {
    if (candidate.device_id !== deviceId) continue;
    const looksLikeSignal = /rssi|lqi/i.test(candidate.entity_id);
    const state = states[candidate.entity_id];
    const unit = state?.attributes.unit_of_measurement;
    if (!looksLikeSignal && unit !== "dBm") continue;
    const value = state ? Number(state.state) : NaN;
    if (!Number.isNaN(value)) return value;
  }
  return null;
}

export function formatLastSeen(lastChanged: string | undefined): string {
  if (!lastChanged) return "unknown";
  const deltaMs = Date.now() - new Date(lastChanged).getTime();
  const minutes = Math.floor(deltaMs / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/**
 * Provisional stand-in for Part 9's real offline detection (a later build
 * phase): if every cloud-route entity is unavailable at once, that's
 * "internet is down" rather than "this one device happens to be off."
 */
export function deriveInternetUp(cloudStates: HassState[]): boolean {
  if (cloudStates.length === 0) return true;
  return cloudStates.some((s) => s.state !== "unavailable");
}

export type StatusLine =
  | { kind: "online"; dbm: number | null }
  | { kind: "offline"; lastSeenLabel: string | null }
  | { kind: "internet_down" };

export function computeStatusLine(
  state: HassState | undefined,
  route: Route,
  dbm: number | null,
  internetUp: boolean,
): StatusLine {
  const available = state ? state.state !== "unavailable" : false;
  if (available) return { kind: "online", dbm: route === "zigbee" ? dbm : null };
  if (route === "cloud") {
    return internetUp ? { kind: "offline", lastSeenLabel: null } : { kind: "internet_down" };
  }
  return { kind: "offline", lastSeenLabel: formatLastSeen(state?.last_changed) };
}

export interface DashboardTile {
  entityId: string;
  domain: string;
  name: string;
  areaId: string | null;
  route: Route;
  state: HassState | undefined;
  status: StatusLine;
}

export function selectDashboardTiles(
  entities: Record<string, EntityRegistryEntry>,
  devices: Record<string, DeviceRegistryEntry>,
  states: Record<string, HassState>,
): DashboardTile[] {
  const entityList = Object.values(entities);
  const cloudStates = entityList
    .filter((e) => deriveRoute(e, devices) === "cloud")
    .map((e) => states[e.entity_id])
    .filter((s): s is HassState => !!s);
  const internetUp = deriveInternetUp(cloudStates);

  const tiles = entityList
    .filter((entity) => DASHBOARD_DOMAINS.has(domainOf(entity.entity_id)))
    .filter((entity) => entity.hidden_by === null)
    .filter((entity) => entity.entity_category === null)
    .map((entity): DashboardTile => {
      const device = entity.device_id ? devices[entity.device_id] : undefined;
      const route = deriveRoute(entity, devices);
      const state = states[entity.entity_id];
      const dbm = findDbmForDevice(entity.device_id, entityList, states);
      return {
        entityId: entity.entity_id,
        domain: domainOf(entity.entity_id),
        name: entity.name ?? device?.name_by_user ?? device?.name ?? entity.entity_id,
        areaId: resolveAreaId(entity, device),
        route,
        state,
        status: computeStatusLine(state, route, dbm, internetUp),
      };
    });

  // Stored user order isn't implemented yet (needs the drag-to-reorder UI to
  // produce one) — falls back to name, per Part 5's "stored order -> else name".
  return tiles.sort((a, b) => a.name.localeCompare(b.name));
}

export function selectWeatherEntity(states: Record<string, HassState>): HassState | null {
  const entry = Object.values(states).find((s) => domainOf(s.entity_id) === "weather");
  return entry ?? null;
}

/** No coordinator -> hide the "Mesh Active" footer, don't fake it. */
export function selectHasZigbeeCoordinator(
  entities: Record<string, EntityRegistryEntry>,
  devices: Record<string, DeviceRegistryEntry>,
): boolean {
  return Object.values(entities).some((e) => deriveRoute(e, devices) === "zigbee");
}

export function selectRoomList(
  tiles: DashboardTile[],
  areas: Record<string, AreaRegistryEntry>,
): AreaRegistryEntry[] {
  const usedAreaIds = new Set(tiles.map((t) => t.areaId).filter((id): id is string => !!id));
  return Object.values(areas)
    .filter((a) => usedAreaIds.has(a.area_id))
    .sort((a, b) => a.name.localeCompare(b.name));
}
