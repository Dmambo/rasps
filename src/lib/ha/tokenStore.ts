import * as SecureStore from "expo-secure-store";

/**
 * Part 2 non-negotiable: refresh token in Keychain/Keystore, nowhere else.
 * Access token lives only in memory — never persisted, never written to a file.
 * Losing it on process kill is correct; the refresh token re-derives it.
 */
const REFRESH_TOKEN_KEY = "core.ha.refreshToken";
const SERVER_BASE_URL_KEY = "core.ha.serverBaseUrl";
const BIOMETRIC_ENABLED_KEY = "core.ha.biometricEnabled";

let accessTokenMemory: string | null = null;
let accessTokenExpiresAt: number | null = null;

export const AccessToken = {
  get(): string | null {
    return accessTokenMemory;
  },
  /** @param expiresInSeconds from the token response's `expires_in`. */
  set(token: string, expiresInSeconds: number) {
    accessTokenMemory = token;
    accessTokenExpiresAt = Date.now() + expiresInSeconds * 1000;
  },
  /** True once we're within 60s of expiry — the proactive-refresh threshold from Part 2. */
  isNearExpiry(): boolean {
    if (!accessTokenExpiresAt) return true;
    return Date.now() >= accessTokenExpiresAt - 60_000;
  },
  clear() {
    accessTokenMemory = null;
    accessTokenExpiresAt = null;
  },
};

export const RefreshToken = {
  async get(): Promise<string | null> {
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  },
  async set(token: string): Promise<void> {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
  },
  async clear(): Promise<void> {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  },
};

/** The HA base URL (local or remote) the current refresh token was issued by. */
export const ServerBaseUrl = {
  async get(): Promise<string | null> {
    return SecureStore.getItemAsync(SERVER_BASE_URL_KEY);
  },
  async set(url: string): Promise<void> {
    await SecureStore.setItemAsync(SERVER_BASE_URL_KEY, url);
  },
  async clear(): Promise<void> {
    await SecureStore.deleteItemAsync(SERVER_BASE_URL_KEY);
  },
};

export const BiometricPreference = {
  async get(): Promise<boolean> {
    return (await SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY)) === "true";
  },
  async set(enabled: boolean): Promise<void> {
    await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, enabled ? "true" : "false");
  },
};

/** Full sign-out: called on refresh failure per Part 2/10. Socket close is the caller's job. */
export async function clearSession(): Promise<void> {
  AccessToken.clear();
  await RefreshToken.clear();
  await ServerBaseUrl.clear();
}
