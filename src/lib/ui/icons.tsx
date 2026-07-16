import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import type { ColorValue } from "react-native";

type MaterialIconName = ComponentProps<typeof MaterialIcons>["name"];
type CommunityIconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

type IconEntry =
  | { set: "material"; name: MaterialIconName }
  | { set: "community"; name: CommunityIconName };

/**
 * The design was exported from a web tool using Google's "Material Symbols
 * Outlined" font, addressed by ligature name (e.g. <span class="material-symbols-outlined">
 * lightbulb</span>). RN has no equivalent ligature mechanism, and Material Symbols
 * isn't one of Expo's bundled icon fonts. Most names below are shared verbatim
 * with the older "Material Icons" set Expo already bundles; the rest (newer,
 * Symbols-only glyphs) get a documented closest-match substitute from
 * MaterialCommunityIcons. Patch entries here — never invent a new icon name
 * elsewhere in the app.
 */
const ICON_MAP: Record<string, IconEntry> = {
  // Present verbatim in classic Material Icons
  hub: { set: "material", name: "hub" },
  add: { set: "material", name: "add" },
  remove: { set: "material", name: "remove" },
  sensors: { set: "material", name: "sensors" },
  lightbulb: { set: "material", name: "lightbulb" },
  power: { set: "material", name: "power" },
  power_settings_new: { set: "material", name: "power-settings-new" },
  wifi_off: { set: "material", name: "wifi-off" },
  cloud_off: { set: "material", name: "cloud-off" },
  cloud_queue: { set: "material", name: "cloud-queue" },
  auto_awesome: { set: "material", name: "auto-awesome" },
  person: { set: "material", name: "person" },
  arrow_back: { set: "material", name: "arrow-back" },
  arrow_forward: { set: "material", name: "arrow-forward" },
  expand_more: { set: "material", name: "expand-more" },
  chevron_right: { set: "material", name: "chevron-right" },
  settings: { set: "material", name: "settings" },
  kitchen: { set: "material", name: "kitchen" },
  calendar_month: { set: "material", name: "calendar-month" },
  timer: { set: "material", name: "timer" },
  share: { set: "material", name: "share" },
  help_outline: { set: "material", name: "help-outline" },
  play_circle: { set: "material", name: "play-circle-filled" },
  thermostat: { set: "material", name: "thermostat" },
  schedule: { set: "material", name: "schedule" },
  bolt: { set: "material", name: "bolt" },
  link: { set: "material", name: "link" },
  error: { set: "material", name: "error" },
  info: { set: "material", name: "info" },
  wb_sunny: { set: "material", name: "wb-sunny" },
  lock: { set: "material", name: "lock" },
  lock_open: { set: "material", name: "lock-open" },
  fingerprint: { set: "material", name: "fingerprint" },
  qr_code_scanner: { set: "material", name: "qr-code-scanner" },
  notifications: { set: "material", name: "notifications" },
  check_circle: { set: "material", name: "check-circle" },
  close: { set: "material", name: "close" },
  search: { set: "material", name: "search" },
  wifi: { set: "material", name: "wifi" },
  bluetooth: { set: "material", name: "bluetooth" },
  home: { set: "material", name: "home" },
  ac_unit: { set: "material", name: "ac-unit" },
  colorize: { set: "material", name: "colorize" },
  history: { set: "material", name: "history" },

  // Symbols-only (newer) glyphs -> closest MaterialCommunityIcons substitute
  humidity_percentage: { set: "community", name: "water-percent" },
  motion_sensor_active: { set: "community", name: "motion-sensor" },
  potted_plant: { set: "community", name: "flower" },
  home_app_logo: { set: "community", name: "home-variant" },
  device_thermostat: { set: "community", name: "thermostat" },
  mesh: { set: "community", name: "vector-polyline" },
  router: { set: "community", name: "router-wireless" },
};

export type IconName = keyof typeof ICON_MAP;

export function Icon({
  name,
  size = 24,
  color = "#dee2ec",
  filled = false,
}: {
  name: IconName;
  size?: number;
  color?: ColorValue;
  filled?: boolean;
}) {
  const entry = ICON_MAP[name];
  if (!entry) {
    if (__DEV__) {
      console.warn(`[Icon] "${name}" has no mapping in src/lib/ui/icons.tsx — add one.`);
    }
    return null;
  }
  if (entry.set === "community") {
    return <MaterialCommunityIcons name={entry.name} size={size} color={color} />;
  }
  // Classic Material Icons has no separate outline/filled family; `filled` is
  // accepted for API parity with the design's FILL 0/1 states and currently
  // a no-op here — revisit if a glyph needs a visibly different filled form.
  void filled;
  return <MaterialIcons name={entry.name} size={size} color={color} />;
}
