import { Text, View } from "react-native";

export default function Me() {
  return (
    <View className="flex-1 bg-background px-margin-edge pt-xl">
      <Text className="font-label-caps text-label-caps text-primary tracking-[0.2em] mb-sm">
        ME · TAB 3 OF 3
      </Text>
      <Text className="font-headline-md text-headline-md text-on-surface mb-sm">me_tab_overview</Text>
      <Text className="font-body-lg text-body-lg text-on-surface-variant">
        No "Premium Member" badge here — that label has no backing source (Part 0). Connection
        status, Message Centre, and account/security land in later phases.
      </Text>
    </View>
  );
}
