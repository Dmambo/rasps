import type { DeviceRegistryEntry, EntityRegistryEntry } from "./types";

/**
 * The "signature" from Part 4 — what a tile's physics-based treatment (mesh
 * icon + dBm, LAN pulse, cloud icon, ...) is keyed off. Never derive this from
 * the entity_id string; always platform + (for mqtt) the via_device chain.
 */
export type Route = "zigbee" | "wifi" | "ble" | "cloud" | "bridge" | "local";

const WIFI_PLATFORMS = new Set(["esphome", "tasmota", "shelly", "wled"]);
const BLE_PLATFORMS = new Set(["bluetooth", "bthome", "ibeacon"]);
const CLOUD_PLATFORMS = new Set(["tuya", "smartlife"]);
const BRIDGE_PLATFORMS = new Set(["hue", "deconz"]);

/**
 * mqtt is a transport, not a radio. A device only counts as Zigbee-over-MQTT
 * if it hangs off a Zigbee2MQTT bridge device via `via_device_id` — resolved
 * by checking the bridge device's own identifiers/manufacturer, since Z2M
 * registers its bridge with a manufacturer of "Zigbee2MQTT".
 */
function isZigbee2MqttBridge(device: DeviceRegistryEntry | undefined): boolean {
  if (!device) return false;
  if (device.manufacturer?.toLowerCase().includes("zigbee2mqtt")) return true;
  return device.identifiers.some(([domain, id]) =>
    domain === "mqtt" ? id.toLowerCase().includes("zigbee2mqtt") : false,
  );
}

export function deriveRoute(
  entity: EntityRegistryEntry,
  devicesById: Record<string, DeviceRegistryEntry>,
): Route {
  const platform = entity.platform;

  if (platform === "zha") return "zigbee";

  if (platform === "mqtt") {
    const device = entity.device_id ? devicesById[entity.device_id] : undefined;
    const bridge = device?.via_device_id ? devicesById[device.via_device_id] : undefined;
    return isZigbee2MqttBridge(bridge) ? "zigbee" : "local";
  }

  if (WIFI_PLATFORMS.has(platform)) return "wifi";
  if (BLE_PLATFORMS.has(platform)) return "ble";
  if (CLOUD_PLATFORMS.has(platform)) return "cloud";
  if (BRIDGE_PLATFORMS.has(platform)) return "bridge";
  return "local";
}
