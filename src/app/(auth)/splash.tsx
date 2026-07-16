import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import * as LocalAuthentication from "expo-local-authentication";

import { Icon } from "@/lib/ui/icons";
import { colors } from "@/lib/ui/tokens";
import { BiometricPreference, RefreshToken } from "@/lib/ha/tokenStore";

const STATUS_STEPS = ["Starting", "Checking session", "System Ready"];

/**
 * LAUNCH gate from Part 2: refresh token in Keychain? no -> server-discovery;
 * yes -> biometric gate (if enrolled) -> home. The Enable/Skip biometric
 * *enrollment* screen is a separate one-time step after first sign-in
 * (see biometric-setup.tsx) — this is the silent unlock check on every
 * subsequent launch, which is why it has no dedicated screen of its own in
 * the design: the OS draws that UI, not us.
 */
export default function Splash() {
  const router = useRouter();
  const [statusIndex, setStatusIndex] = useState(0);
  const [locked, setLocked] = useState(false);
  const ranRef = useRef(false);

  async function proceed() {
    const refreshToken = await RefreshToken.get();
    if (!refreshToken) {
      router.replace("/server-discovery");
      return;
    }

    setStatusIndex(1);
    const biometricEnabled = await BiometricPreference.get();
    if (biometricEnabled) {
      const hardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = hardware && (await LocalAuthentication.isEnrolledAsync());
      if (enrolled) {
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: "Unlock Core",
        });
        if (!result.success) {
          setLocked(true);
          return;
        }
      }
    }

    setStatusIndex(2);
    // Actual refresh + WS connect happens once the data layer (Part 4) exists;
    // for now the gate itself is the deliverable.
    router.replace("/home");
  }

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;
    void proceed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (locked) {
    return (
      <View className="flex-1 bg-background items-center justify-center px-margin-edge gap-lg">
        <Icon name="lock" size={56} color={colors.onSurfaceVariant} />
        <Text className="font-headline-md text-headline-md text-on-surface text-center">
          Core is locked
        </Text>
        <Pressable
          onPress={() => {
            setLocked(false);
            void proceed();
          }}
          className="h-14 px-xl rounded-xl bg-primary flex-row items-center justify-center active:opacity-80"
        >
          <Text className="font-headline-sm text-headline-sm text-on-primary">Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background items-center justify-between py-xl">
      <View className="h-16" />
      <View className="items-center">
        <Icon name="hub" size={80} color={colors.primary} />
        <Text className="font-headline-md text-headline-md text-primary tracking-tight uppercase mt-md">
          Core
        </Text>
      </View>
      <View className="items-center gap-xs">
        <Text className="font-label-caps text-label-caps text-on-surface-variant tracking-[0.2em] uppercase">
          {STATUS_STEPS[statusIndex]}
        </Text>
        <View className="mt-sm bg-surface-container-low border border-outline-variant px-md py-xs rounded-full">
          <Text className="font-data-sm text-data-sm text-secondary uppercase">
            Protocol: Zigbee 3.0
          </Text>
        </View>
      </View>
    </View>
  );
}
