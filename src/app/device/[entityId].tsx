import { Pressable, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { Icon } from "@/lib/ui/icons";
import { colors } from "@/lib/ui/tokens";
import { useHaDataStore } from "@/lib/ha/dataStore";

/**
 * Placeholder — Part 6 (device detail) replaces this with the real
 * plug/light/climate/etc. branches. This exists now so home_dashboard's
 * "tap body -> device detail" has somewhere real to land in the meantime.
 */
export default function DeviceDetail() {
  const router = useRouter();
  const { entityId } = useLocalSearchParams<{ entityId: string }>();
  const entity = useHaDataStore((s) => (entityId ? s.entities[entityId] : undefined));
  const state = useHaDataStore((s) => (entityId ? s.states[entityId] : undefined));

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center px-margin-edge border-b border-outline-variant">
        <Pressable onPress={() => router.back()} className="mr-2 active:opacity-70">
          <Icon name="arrow_back" color={colors.primary} size={22} />
        </Pressable>
        <Text className="font-headline-sm text-headline-sm text-on-surface" numberOfLines={1}>
          {entity?.name ?? entityId}
        </Text>
      </View>
      <ScrollView className="flex-1 px-margin-edge pt-lg">
        <Text className="font-label-caps text-label-caps text-on-surface-variant mb-xs">STATE</Text>
        <Text className="font-data-lg text-data-lg text-primary mb-lg">
          {state?.state ?? "unknown"}
        </Text>
        <Text className="font-label-caps text-label-caps text-on-surface-variant mb-xs">
          ATTRIBUTES
        </Text>
        <Text className="font-data-sm text-data-sm text-on-surface-variant">
          {state ? JSON.stringify(state.attributes, null, 2) : "—"}
        </Text>
      </ScrollView>
    </View>
  );
}
