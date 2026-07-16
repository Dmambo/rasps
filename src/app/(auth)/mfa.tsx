import { useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";

import { Icon } from "@/lib/ui/icons";
import { colors } from "@/lib/ui/tokens";

/**
 * Styled to match the design, but not part of the real navigation graph: with
 * the OAuth2 flow (sign-in.tsx), MFA is HA's own login_flow page rendered in
 * the system browser, not a screen this app draws. Kept in case that decision
 * changes — see the note in core-app-flow-prompt.md Part 2.
 */
export default function Mfa() {
  const router = useRouter();
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const inputs = useRef<Array<TextInput | null>>([]);

  function setDigit(index: number, value: string) {
    const next = [...digits];
    next[index] = value.slice(-1);
    setDigits(next);
    if (value && index < 5) inputs.current[index + 1]?.focus();
  }

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center px-margin-edge border-b border-outline-variant">
        <Icon name="hub" color={colors.primary} size={20} />
        <Text className="font-headline-md text-headline-sm text-primary tracking-tight ml-2">
          Core
        </Text>
      </View>

      <View className="flex-1 px-margin-edge pt-xl">
        <View className="w-14 h-14 rounded-xl bg-surface-container-high border border-outline-variant items-center justify-center mb-lg">
          <Icon name="lock" color={colors.primary} size={26} />
        </View>
        <Text className="font-display-lg text-display-lg text-on-surface mb-2">
          Two-Factor Authentication
        </Text>
        <Text className="font-body-md text-body-md text-on-surface-variant mb-xl max-w-[280px]">
          Enter the code from your authenticator app.
        </Text>

        <View className="flex-row justify-between gap-2 max-w-sm">
          {digits.map((digit, index) => (
            <TextInput
              key={index}
              ref={(el) => {
                inputs.current[index] = el;
              }}
              value={digit}
              onChangeText={(value) => setDigit(index, value)}
              keyboardType="number-pad"
              maxLength={1}
              className="w-12 h-16 bg-surface-container-highest border border-outline-variant rounded-lg text-center font-data-lg text-data-lg text-primary"
            />
          ))}
        </View>
      </View>

      <View className="p-margin-edge gap-md pb-xl">
        <Pressable
          onPress={() => router.replace("/biometric-setup")}
          className="h-14 bg-primary rounded-xl flex-row items-center justify-center gap-sm active:opacity-80"
        >
          <Text className="font-label-caps text-label-caps text-on-primary uppercase tracking-widest">
            Verify Identity
          </Text>
          <Icon name="arrow_forward" color={colors.onPrimary} size={18} />
        </Pressable>
        <Pressable
          onPress={() => router.back()}
          className="h-14 border border-outline-variant rounded-xl items-center justify-center active:opacity-70"
        >
          <Text className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest">
            Cancel
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
