export interface AreaRegistryEntry {
  area_id: string;
  name: string;
  icon: string | null;
  picture: string | null;
  floor_id: string | null;
  labels: string[];
}

export interface DeviceRegistryEntry {
  id: string;
  area_id: string | null;
  via_device_id: string | null;
  identifiers: [string, string][];
  manufacturer: string | null;
  model: string | null;
  name: string | null;
  name_by_user: string | null;
  disabled_by: string | null;
}

export interface EntityRegistryEntry {
  entity_id: string;
  platform: string;
  device_id: string | null;
  area_id: string | null;
  hidden_by: string | null;
  entity_category: "config" | "diagnostic" | null;
  name: string | null;
}

export interface HassState {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
  last_changed: string;
  last_updated: string;
}

export interface StateChangedEventData {
  entity_id: string;
  old_state: HassState | null;
  new_state: HassState | null;
}

export interface RegistryUpdatedEventData {
  action: "create" | "update" | "remove" | "delete";
  device_id?: string;
  entity_id?: string;
  area_id?: string;
  old_entity_id?: string;
}
