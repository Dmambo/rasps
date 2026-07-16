import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { Icon } from "@/lib/ui/icons";
import { colors } from "@/lib/ui/tokens";
import { useHaDiscovery } from "@/lib/ha/mdns";
import { normalizeServerInput } from "@/lib/ha/serverProbe";

/**
 * mDNS browse for _home-assistant._tcp.local (Part 2). Finding zero servers is
 * the ordinary case, not an error — the manual-entry button is always visible,
 * never gated behind a failed scan.
 */
export default function ServerDiscovery() {
  const router = useRouter();
  const { servers, scanning, rescan } = useHaDiscovery();

  function selectServer(host: string, port: number) {
    router.push({
      pathname: "/sign-in",
      params: { serverUrl: normalizeServerInput(`${host}:${port}`) },
    });
  }

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center justify-between px-margin-edge border-b border-outline-variant">
        <View className="flex-row items-center gap-2">
          <Icon name="hub" color={colors.primary} size={22} />
          <Text className="font-headline-md text-headline-md text-primary tracking-tight">
            Core
          </Text>
        </View>
      </View>

      <ScrollView className="flex-1 px-margin-edge pt-xl" contentContainerStyle={{ paddingBottom: 32 }}>
        <View className="items-center mb-xl">
          <View className="w-20 h-20 bg-surface-container rounded-full items-center justify-center border border-outline-variant mb-md">
            <Icon
              name={scanning ? "search" : "router"}
              color={colors.primary}
              size={36}
            />
          </View>
          <Text className="font-display-lg text-display-lg text-on-surface text-center mb-xs">
            {scanning ? "Finding your server…" : "Scan finished"}
          </Text>
          <Text className="font-body-md text-body-md text-on-surface-variant text-center">
            Ensure your server is on the same local network as your mobile device.
          </Text>
        </View>

        <View className="flex-row justify-between items-center mb-sm px-1">
          <Text className="font-label-caps text-label-caps text-on-surface-variant">
            DISCOVERED DEVICES
          </Text>
          <Text className="font-data-sm text-data-sm text-primary">
            {scanning ? "SCANNING…" : `${servers.length} FOUND`}
          </Text>
        </View>

        {servers.map((server) => (
          <Pressable
            key={server.name}
            onPress={() => selectServer(server.host, server.port)}
            className="rounded-xl p-md flex-row items-center gap-md bg-surface-container border border-outline-variant active:opacity-80 mb-sm"
          >
            <View className="w-12 h-12 bg-primary-container/20 rounded-lg items-center justify-center">
              <Icon name="router" color={colors.primaryContainer} size={22} />
            </View>
            <View className="flex-1">
              <Text className="font-headline-sm text-headline-sm text-on-surface">
                {server.name}
              </Text>
              <Text className="font-data-sm text-data-sm text-on-surface-variant">
                {server.host}:{server.port}
              </Text>
            </View>
            <Icon name="chevron_right" color={colors.onSurfaceVariant} size={22} />
          </Pressable>
        ))}

        {!scanning && servers.length === 0 ? (
          <Pressable
            onPress={rescan}
            className="border border-dashed border-outline-variant rounded-xl p-md flex-row items-center justify-center gap-xs mb-sm active:opacity-70"
          >
            <Icon name="search" color={colors.onSurfaceVariant} size={18} />
            <Text className="font-body-md text-body-md text-on-surface-variant">Scan again</Text>
          </Pressable>
        ) : null}

        <View className="mt-xl">
          <Pressable
            onPress={() => router.push("/manual-entry")}
            className="h-14 flex-row items-center justify-center gap-2 border border-outline rounded-xl active:opacity-70"
          >
            <Icon name="colorize" color={colors.onSurface} size={20} />
            <Text className="font-headline-sm text-headline-sm text-on-surface">
              Enter Address Manually
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <View className="px-margin-edge py-lg border-t border-outline-variant bg-surface flex-row gap-md">
        <Icon name="info" color={colors.tertiaryFixedDim} size={20} />
        <View className="flex-1">
          <Text className="font-body-md text-body-md text-on-surface">Trouble connecting?</Text>
          <Text className="font-label-caps text-[10px] text-on-surface-variant leading-relaxed mt-1">
            CHECK THAT YOUR HOME SERVER IS POWERED ON AND ON THE SAME WI-FI AS THIS PHONE. SUPPORTS
            ZIGBEE, WI-FI, AND BLUETOOTH DEVICES.
          </Text>
        </View>
      </View>
    </View>
  );
}
