import { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { Icon, type IconName } from "@/lib/ui/icons";
import { colors } from "@/lib/ui/tokens";
import { useHaDataStore } from "@/lib/ha/dataStore";
import { bootstrap } from "@/lib/ha/boot";
import { toggleEntity } from "@/lib/ha/services";
import {
  type DashboardTile,
  selectDashboardTiles,
  selectHasZigbeeCoordinator,
  selectRoomList,
  selectWeatherEntity,
} from "@/lib/ha/selectors";
import { useConnectionStore } from "@/lib/ha/connectionStore";

const TOGGLEABLE_DOMAINS = new Set(["light", "switch", "fan"]);

const DOMAIN_ICON: Record<string, IconName> = {
  light: "lightbulb",
  switch: "power",
  fan: "ac_unit",
  binary_sensor: "sensors",
  sensor: "thermostat",
  climate: "device_thermostat",
  cover: "sensors",
  lock: "lock",
};

export default function Home() {
  const router = useRouter();
  const areas = useHaDataStore((s) => s.areas);
  const devices = useHaDataStore((s) => s.devices);
  const entities = useHaDataStore((s) => s.entities);
  const states = useHaDataStore((s) => s.states);
  const bootStatus = useHaDataStore((s) => s.bootStatus);
  const connectionState = useConnectionStore((s) => s.state);
  const [selectedArea, setSelectedArea] = useState<string | null>(null);

  const tiles = useMemo(
    () => selectDashboardTiles(entities, devices, states),
    [entities, devices, states],
  );
  const rooms = useMemo(() => selectRoomList(tiles, areas), [tiles, areas]);
  const weather = useMemo(() => selectWeatherEntity(states), [states]);
  const meshActive = useMemo(
    () => selectHasZigbeeCoordinator(entities, devices),
    [entities, devices],
  );

  const visibleTiles = selectedArea ? tiles.filter((t) => t.areaId === selectedArea) : tiles;
  const controlsDisabled = connectionState !== "connected";

  if (bootStatus === "idle" || bootStatus === "booting") {
    return (
      <View className="flex-1 bg-background items-center justify-center px-margin-edge">
        <Text className="font-body-md text-body-md text-on-surface-variant">
          Loading your home…
        </Text>
      </View>
    );
  }

  if (bootStatus === "error") {
    return (
      <View className="flex-1 bg-background items-center justify-center px-margin-edge gap-md">
        <Icon name="error" color={colors.error} size={32} />
        <Text className="font-body-md text-body-md text-on-surface-variant text-center">
          Couldn't load your home.
        </Text>
        <Pressable
          onPress={() => void bootstrap()}
          className="h-12 px-lg rounded-xl bg-primary items-center justify-center active:opacity-80"
        >
          <Text className="font-headline-sm text-headline-sm text-on-primary">Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center justify-between px-margin-edge border-b border-outline-variant">
        <View className="flex-row items-center gap-2">
          <Icon name="hub" color={colors.primary} size={20} />
          <Text className="font-headline-md text-headline-md text-primary tracking-tight">
            My Home
          </Text>
        </View>
        {connectionState === "reconnecting" ? (
          <View className="flex-row items-center gap-xs bg-surface-container-highest px-sm py-1 rounded-full">
            <Icon name="wifi_off" color={colors.tertiaryFixedDim} size={14} />
            <Text className="font-data-sm text-data-sm text-tertiary-fixed-dim">
              Reconnecting…
            </Text>
          </View>
        ) : null}
      </View>

      <ScrollView
        className="flex-1 px-margin-edge pt-lg"
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={() => void bootstrap()} />
        }
      >
        {tiles.length === 0 ? (
          <View className="items-center justify-center py-xl gap-md">
            <Icon name="sensors" color={colors.onSurfaceVariant} size={40} />
            <Text className="font-body-lg text-body-lg text-on-surface-variant text-center">
              No devices yet. Add one from the Home Assistant hub.
            </Text>
          </View>
        ) : (
          <>
            {weather ? (
              <View className="mb-lg flex-row items-center justify-between p-md rounded-xl bg-surface-container border border-outline-variant">
                <View className="flex-row items-center gap-3">
                  <Icon name="wb_sunny" color={colors.tertiaryFixedDim} size={20} />
                  <Text className="font-data-lg text-data-lg text-on-surface">
                    {weather.attributes.temperature != null
                      ? `${String(weather.attributes.temperature)}°`
                      : weather.state}
                  </Text>
                </View>
                {weather.attributes.humidity != null ? (
                  <View className="flex-row items-center gap-2">
                    <Icon name="humidity_percentage" color={colors.primary} size={16} />
                    <Text className="font-data-sm text-data-sm text-on-surface-variant">
                      {String(weather.attributes.humidity)}% Humidity
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {rooms.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-lg -mx-margin-edge px-margin-edge">
                <View className="flex-row gap-2">
                  <Pressable
                    onPress={() => setSelectedArea(null)}
                    className="px-lg py-2 rounded-full"
                    style={{
                      backgroundColor: selectedArea === null ? colors.primary : colors.surfaceContainer,
                      borderWidth: selectedArea === null ? 0 : 1,
                      borderColor: colors.outlineVariant,
                    }}
                  >
                    <Text
                      className="font-label-caps text-label-caps"
                      style={{ color: selectedArea === null ? colors.onPrimary : colors.onSurfaceVariant }}
                    >
                      All Devices
                    </Text>
                  </Pressable>
                  {rooms.map((room) => (
                    <Pressable
                      key={room.area_id}
                      onPress={() => setSelectedArea(room.area_id)}
                      className="px-lg py-2 rounded-full"
                      style={{
                        backgroundColor:
                          selectedArea === room.area_id ? colors.primary : colors.surfaceContainer,
                        borderWidth: selectedArea === room.area_id ? 0 : 1,
                        borderColor: colors.outlineVariant,
                      }}
                    >
                      <Text
                        className="font-label-caps text-label-caps"
                        style={{
                          color:
                            selectedArea === room.area_id ? colors.onPrimary : colors.onSurfaceVariant,
                        }}
                      >
                        {room.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            ) : null}

            <View className="flex-row flex-wrap gap-4">
              {visibleTiles.map((tile) => (
                <DeviceTile
                  key={tile.entityId}
                  tile={tile}
                  disabled={controlsDisabled}
                  onPress={() =>
                    router.push({ pathname: "/device/[entityId]", params: { entityId: tile.entityId } })
                  }
                />
              ))}
            </View>

            {meshActive ? (
              <View className="flex-row items-center gap-2 mt-xl justify-center opacity-70">
                <Icon name="hub" color={colors.secondary} size={16} />
                <Text className="font-data-sm text-data-sm text-secondary uppercase">
                  Mesh Active
                </Text>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function DeviceTile({
  tile,
  disabled,
  onPress,
}: {
  tile: DashboardTile;
  disabled: boolean;
  onPress: () => void;
}) {
  const toggleable = TOGGLEABLE_DOMAINS.has(tile.domain);
  const isOn = tile.state?.state === "on";
  const icon = DOMAIN_ICON[tile.domain] ?? "sensors";

  const statusText =
    tile.status.kind === "online"
      ? `Online${tile.status.dbm != null ? ` · ${tile.status.dbm}dBm` : ""}`
      : tile.status.kind === "internet_down"
        ? "Internet Down"
        : `Offline${tile.status.lastSeenLabel ? ` • Last seen ${tile.status.lastSeenLabel}` : ""}`;

  const wide = !toggleable;

  return (
    <Pressable
      onPress={onPress}
      className="rounded-xl p-md bg-surface-container border"
      style={{
        width: wide ? "100%" : "47%",
        borderColor: isOn ? colors.primary : colors.outlineVariant,
      }}
    >
      <View className="flex-row justify-between items-start mb-sm">
        <View
          className="w-12 h-12 rounded-lg items-center justify-center"
          style={{ backgroundColor: isOn ? `${colors.primaryContainer}33` : colors.surfaceContainerHighest }}
        >
          <Icon name={icon} color={isOn ? colors.primary : colors.onSurfaceVariant} size={22} />
        </View>
        {tile.status.kind === "internet_down" ? (
          <Icon name="cloud_off" color={colors.tertiaryFixedDim} size={18} />
        ) : null}
      </View>

      <Text className="font-headline-sm text-headline-sm text-on-surface mb-1" numberOfLines={1}>
        {tile.name}
      </Text>

      <View className="flex-row items-center justify-between">
        <Text
          className="font-data-sm text-data-sm uppercase"
          style={{
            color: tile.status.kind === "internet_down" ? colors.tertiaryFixedDim : colors.onSurfaceVariant,
          }}
        >
          {statusText}
        </Text>
        {toggleable && tile.state ? (
          <Pressable
            disabled={disabled}
            onPress={() => toggleEntity(tile.entityId, tile.domain, tile.route)}
            className="w-10 h-6 rounded-full p-1 justify-center"
            style={{
              backgroundColor: isOn ? colors.primary : colors.surfaceContainerHighest,
              opacity: disabled ? 0.4 : 1,
            }}
          >
            <View
              className="w-4 h-4 rounded-full"
              style={{
                backgroundColor: isOn ? colors.onPrimary : colors.outline,
                transform: [{ translateX: isOn ? 16 : 0 }],
              }}
            />
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}
