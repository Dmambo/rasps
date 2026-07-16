import { Text, View } from "react-native";

export default function Smart() {
  return (
    <View className="flex-1 bg-background px-margin-edge pt-xl">
      <Text className="font-label-caps text-label-caps text-primary tracking-[0.2em] mb-sm">
        SMART · TAB 2 OF 3
      </Text>
      <Text className="font-headline-md text-headline-md text-on-surface mb-sm">
        Automations &amp; Scenes
      </Text>
      <Text className="font-body-lg text-body-lg text-on-surface-variant">
        Phase 6 builds the IF/THEN ⇄ trigger/condition/action translation layer here — the
        hardest part of the whole app.
      </Text>
    </View>
  );
}
