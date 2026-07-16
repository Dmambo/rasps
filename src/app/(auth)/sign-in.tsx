import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as LocalAuthentication from "expo-local-authentication";

import { Icon } from "@/lib/ui/icons";
import { colors } from "@/lib/ui/tokens";
import { signIn } from "@/lib/ha/oauth";

/**
 * This is a bridge screen, not a login form. The design mocked up a
 * username/password card, but rendering our own copy of HA's login UI would
 * mean the user types credentials into a form *we* control instead of HA's
 * real page — exactly what OAuth exists to avoid. The actual login (and MFA,
 * if HA has it configured) happens in the system browser on HA's own page;
 * this screen just launches that and reacts to the result.
 */
export default function SignIn() {
  const router = useRouter();
  const { serverUrl } = useLocalSearchParams<{ serverUrl: string }>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startSignIn() {
    if (!serverUrl) {
      setError("No server address to sign in to. Go back and pick one.");
      return;
    }
    setPending(true);
    setError(null);
    const result = await signIn(serverUrl);
    setPending(false);

    if (!result.success) {
      setError(result.error);
      return;
    }

    const hardware = await LocalAuthentication.hasHardwareAsync();
    const enrolled = hardware && (await LocalAuthentication.isEnrolledAsync());
    router.replace(enrolled ? "/biometric-setup" : "/home");
  }

  return (
    <View className="flex-1 bg-background items-center justify-center px-margin-edge">
      <View className="w-full max-w-md">
        <View className="items-center mb-xl">
          <View className="flex-row items-center gap-lg mb-md">
            <View className="w-16 h-16 rounded-xl bg-surface-container-high border border-outline-variant items-center justify-center">
              <Icon name="hub" color={colors.primary} size={32} />
            </View>
            <View className="w-4 h-px bg-outline-variant" />
            <View className="w-16 h-16 rounded-xl bg-surface-container-high border border-outline-variant items-center justify-center">
              <Icon name="home" color={colors.onSurfaceVariant} size={32} />
            </View>
          </View>
          <Text className="font-headline-sm text-headline-sm text-on-surface mb-xs">
            OAuth2 Authorization
          </Text>
          <Text className="font-body-md text-body-md text-on-surface-variant text-center px-md">
            Core is requesting access to your Home Assistant instance.
          </Text>
        </View>

        <View className="bg-surface-container border border-outline-variant rounded-xl p-lg">
          <View className="mb-lg border-b border-outline-variant pb-md">
            <Text className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest mb-1">
              Instance URL
            </Text>
            <View className="flex-row items-center gap-xs">
              <Icon name="lock" color={colors.primary} size={14} />
              <Text className="font-data-sm text-data-sm text-primary">
                {serverUrl ?? "No server selected"}
              </Text>
            </View>
          </View>

          <Text className="font-body-md text-body-md text-on-surface-variant mb-md leading-relaxed">
            You'll sign in on Home Assistant's own page in a secure browser tab — Core never sees
            your password.
          </Text>

          <Pressable
            onPress={startSignIn}
            disabled={pending || !serverUrl}
            className="w-full bg-primary rounded-lg py-md flex-row items-center justify-center gap-sm active:opacity-80"
            style={{ opacity: pending || !serverUrl ? 0.6 : 1 }}
          >
            {pending ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Text className="font-headline-sm text-headline-sm text-on-primary">
                Continue to Home Assistant
              </Text>
            )}
          </Pressable>

          {error ? (
            <View className="flex-row items-center gap-xs mt-md">
              <Icon name="error" color={colors.error} size={16} />
              <Text className="font-body-md text-body-md flex-1" style={{ color: colors.error }}>
                {error}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}
