import { useEffect } from "react";
import { Tabs } from "expo-router";

import { Icon } from "@/lib/ui/icons";
import { colors } from "@/lib/ui/tokens";
import { haSocket } from "@/lib/ha/socket";
import { bootstrap, stopBoot } from "@/lib/ha/boot";

export default function TabsLayout() {
  useEffect(() => {
    // Fires on the initial auth_ok and again after every reconnect — the
    // boot sequence (Part 4) doubles as Part 3's "full resync, don't trust
    // cache" on reconnect for free, since it always replaces store state.
    haSocket.onAuthenticated = () => void bootstrap();
    void haSocket.connect();
    return () => {
      haSocket.onAuthenticated = null;
      haSocket.close();
      stopBoot();
    };
  }, []);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.onSurfaceVariant,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.outlineVariant,
          borderTopWidth: 1,
          height: 64,
        },
        tabBarLabelStyle: {
          fontFamily: "Inter_700Bold",
          fontSize: 11,
          letterSpacing: 0.5,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => <Icon name="home" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="smart"
        options={{
          title: "Smart",
          tabBarIcon: ({ color, size }) => <Icon name="auto_awesome" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: "Me",
          tabBarIcon: ({ color, size }) => <Icon name="person" color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
