import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { JetBrainsMono_500Medium } from "@expo-google-fonts/jetbrains-mono";

/**
 * Keys here are the exact fontFamily names referenced by tailwind.config.js.
 * expo-google-fonts ships one static file per weight (no variable font), so
 * every weight the design uses is loaded and named explicitly rather than
 * relying on RN's `fontWeight` to pick a variant of a single family.
 */
export function useAppFonts() {
  return useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    JetBrainsMono_500Medium,
  });
}
