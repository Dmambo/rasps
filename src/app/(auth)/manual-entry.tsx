import { useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";

import { Icon } from "@/lib/ui/icons";
import { colors } from "@/lib/ui/tokens";
import { probeServer } from "@/lib/ha/serverProbe";

export default function ManualEntry() {
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function connect() {
    if (!address.trim()) return;
    setChecking(true);
    setError(null);
    const result = await probeServer(address);
    setChecking(false);
    if (result.ok) {
      router.push({ pathname: "/sign-in", params: { serverUrl: result.baseUrl } });
    } else {
      setError(result.message);
    }
  }

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center px-margin-edge border-b border-outline-variant">
        <Pressable onPress={() => router.back()} className="mr-2 active:opacity-70">
          <Icon name="arrow_back" color={colors.primary} size={22} />
        </Pressable>
        <Text className="font-headline-md text-headline-md text-primary tracking-tight">Core</Text>
      </View>

      <View className="flex-1 px-margin-edge pt-xl">
        <Text className="font-headline-md text-headline-md text-on-surface mb-xs">
          Enter your Home Assistant URL
        </Text>
        <Text className="font-body-md text-body-md text-on-surface-variant mb-lg">
          Manual configuration for local or remote servers.
        </Text>

        <View className="flex-row justify-between items-center px-1 mb-sm">
          <Text className="font-label-caps text-label-caps text-on-surface-variant">
            SERVER ADDRESS
          </Text>
          <Text className="font-data-sm text-data-sm text-primary">HTTPS RECOMMENDED</Text>
        </View>
        <View className="relative mb-sm">
          <TextInput
            value={address}
            onChangeText={(text) => {
              setAddress(text);
              setError(null);
            }}
            placeholder="http://192.168.1.5:8123"
            placeholderTextColor={colors.surfaceContainerHighest}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            className="w-full bg-surface-container border rounded-lg h-14 px-md font-data-lg text-data-lg text-primary"
            style={{ borderColor: error ? colors.error : colors.outlineVariant }}
          />
        </View>

        {error ? (
          <View className="flex-row items-center gap-xs px-1 mb-sm">
            <Icon name="error" color={colors.error} size={18} />
            <Text className="font-body-md text-body-md" style={{ color: colors.error }}>
              {error}
            </Text>
          </View>
        ) : null}

        <View className="mt-md p-md bg-surface-container-low border border-outline-variant/30 rounded-xl flex-row gap-md">
          <Icon name="info" color={colors.tertiary} size={20} />
          <Text className="font-body-md text-body-md text-on-surface-variant flex-1 leading-relaxed">
            Use a domain name for remote access. An IP address only works on the same local
            network.
          </Text>
        </View>
      </View>

      <View className="p-margin-edge pb-xl">
        <Pressable
          onPress={connect}
          disabled={checking || address.trim().length < 3}
          className="h-16 bg-primary rounded-xl flex-row items-center justify-center gap-sm active:opacity-80"
          style={{ opacity: checking || address.trim().length < 3 ? 0.5 : 1 }}
        >
          {checking ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <>
              <Text className="font-headline-sm text-headline-sm text-on-primary">Connect</Text>
              <Icon name="arrow_forward" color={colors.onPrimary} size={20} />
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}
