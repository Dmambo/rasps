import { Redirect } from "expo-router";

/**
 * Every launch enters at splash.tsx, which does the actual gate check
 * (refresh token in Keychain? biometric enrolled?) — see PART 2 of
 * core-app-flow-prompt.md.
 */
export default function Index() {
  return <Redirect href="/splash" />;
}
