import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import * as LocalAuthentication from "expo-local-authentication";

import { Icon } from "@/lib/ui/icons";
import { colors } from "@/lib/ui/tokens";
import { BiometricPreference } from "@/lib/ha/tokenStore";

/**
 * One-time enrollment prompt shown right after a successful sign-in (not the
 * silent unlock check on every launch — that lives in splash.tsx and uses the
 * OS's own biometric UI, no screen of ours needed).
 */
export default function BiometricSetup() {
  const router = useRouter();
  const [verifying, setVerifying] = useState(false);

  async function enable() {
    setVerifying(true);
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: "Confirm to enable biometric unlock",
    });
    setVerifying(false);
    if (result.success) {
      await BiometricPreference.set(true);
    }
    router.replace("/home");
  }

  async function skip() {
    await BiometricPreference.set(false);
    router.replace("/home");
  }

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center px-margin-edge border-b border-outline-variant">
        <Icon name="hub" color={colors.primary} size={20} />
        <Text className="font-headline-md text-headline-md text-primary tracking-tight ml-2">
          Core
        </Text>
      </View>

      <View className="flex-1 items-center justify-center px-margin-edge">
        <View className="items-center mb-xl">
          <Icon name="fingerprint" color={colors.primary} size={64} />
        </View>

        <View className="items-center max-w-sm mb-xl">
          <Text className="font-display-lg text-display-lg text-on-background mb-sm text-center">
            Enable Biometric Unlock?
          </Text>
          <Text className="font-body-lg text-body-lg text-on-surface-variant text-center">
            Use Face ID or fingerprint for faster access to Core. Your biometric data stays on
            your device.
          </Text>
        </View>

        <View className="w-full max-w-xs bg-surface-container-low border border-outline-variant rounded-xl p-md mb-xl gap-base">
          <View className="flex-row justify-between items-center">
            <Text className="font-label-caps text-label-caps text-outline uppercase">
              Security Protocol
            </Text>
            <Text className="font-data-sm text-data-sm text-secondary">ENCRYPTED</Text>
          </View>
          <View className="flex-row justify-between items-center">
            <Text className="font-label-caps text-label-caps text-outline uppercase">
              Local Storage
            </Text>
            <Text className="font-data-sm text-data-sm text-on-surface">HARDWARE_KEYSTORE</Text>
          </View>
        </View>

        <View className="w-full max-w-sm gap-md">
          <Pressable
            onPress={enable}
            disabled={verifying}
            className="h-14 bg-primary rounded-xl items-center justify-center flex-row gap-sm active:opacity-80"
          >
            {verifying ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Text className="font-headline-sm text-headline-sm text-on-primary">Enable</Text>
            )}
          </Pressable>
          <Pressable
            onPress={skip}
            className="h-12 border border-outline-variant rounded-xl items-center justify-center active:opacity-70"
          >
            <Text className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest">
              Skip for now
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
