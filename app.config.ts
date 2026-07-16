import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "Core",
  slug: "core-smart-home",
  scheme: "core",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "dark",
  backgroundColor: "#0f141b",
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.core.smarthome",
    infoPlist: {
      NSLocalNetworkUsageDescription:
        "Core discovers your Home Assistant hub on the local network.",
      NSBonjourServices: ["_home-assistant._tcp"],
    },
  },
  android: {
    package: "com.core.smarthome",
    adaptiveIcon: {
      backgroundColor: "#0f141b",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: "./assets/favicon.png",
    bundler: "metro",
  },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      {
        image: "./assets/splash-icon.png",
        resizeMode: "contain",
        backgroundColor: "#0f141b",
      },
    ],
    "expo-font",
    [
      "expo-build-properties",
      {
        // Default NDK 27.1.12297006 fails to link libc++ on this machine (a known,
        // unresolved-upstream Windows + New Architecture issue affecting
        // react-native-screens/reanimated/worklets — undefined operator new/delete
        // etc at buildCMakeDebug). Trying the other NDK already installed locally
        // (29.0.14206865) as a cheap experiment before reaching for EAS cloud
        // builds or WSL2. Revert to unset if this doesn't help.
        android: { ndkVersion: "29.0.14206865" },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
};

export default config;
