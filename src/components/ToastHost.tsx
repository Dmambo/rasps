import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useToastStore } from "@/lib/ui/toast";

export function ToastHost() {
  const message = useToastStore((s) => s.message);
  const insets = useSafeAreaInsets();
  if (!message) return null;

  return (
    <View
      pointerEvents="none"
      className="absolute left-margin-edge right-margin-edge bg-surface-container-highest border border-outline-variant rounded-xl px-md py-sm"
      style={{ bottom: insets.bottom + 96 }}
    >
      <Text className="font-body-md text-body-md text-on-surface text-center">{message}</Text>
    </View>
  );
}
