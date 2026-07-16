import * as WebBrowser from "expo-web-browser";
import * as Crypto from "expo-crypto";

import { HA_OAUTH_CLIENT_ID, HA_OAUTH_REDIRECT_URI } from "./authConfig";
import { AccessToken, RefreshToken, ServerBaseUrl, clearSession } from "./tokenStore";

WebBrowser.maybeCompleteAuthSession();

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
};

export type SignInResult = { success: true } | { success: false; error: string };

async function exchangeToken(
  serverBaseUrl: string,
  body: Record<string, string>,
): Promise<TokenResponse> {
  const response = await fetch(`${serverBaseUrl}/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body).toString(),
  });
  if (!response.ok) {
    throw new Error(`Token request failed (${response.status})`);
  }
  return response.json();
}

/**
 * Authorization-code flow per Part 2. Deliberately does not render our own
 * username/password form — that would mean the user types credentials into UI
 * we control instead of HA's real login page, which defeats the point of using
 * OAuth at all. The system browser (ASWebAuthenticationSession / Custom Tab)
 * is what actually shows HA's page; MFA, if HA has it configured, happens there
 * too, which is why this app has no separate MFA screen in the real flow.
 */
export async function signIn(serverBaseUrl: string): Promise<SignInResult> {
  const state = Crypto.randomUUID();
  const authorizeUrl =
    `${serverBaseUrl}/auth/authorize` +
    `?client_id=${encodeURIComponent(HA_OAUTH_CLIENT_ID)}` +
    `&redirect_uri=${encodeURIComponent(HA_OAUTH_REDIRECT_URI)}` +
    `&state=${encodeURIComponent(state)}`;

  const result = await WebBrowser.openAuthSessionAsync(authorizeUrl, HA_OAUTH_REDIRECT_URI);

  if (result.type !== "success") {
    return { success: false, error: "Sign-in was cancelled." };
  }

  const redirectUrl = new URL(result.url);
  const code = redirectUrl.searchParams.get("code");
  const returnedState = redirectUrl.searchParams.get("state");

  if (!code) {
    return { success: false, error: "Home Assistant didn't return an authorization code." };
  }
  if (returnedState !== state) {
    return { success: false, error: "Sign-in response didn't match this request. Try again." };
  }

  try {
    const tokens = await exchangeToken(serverBaseUrl, {
      grant_type: "authorization_code",
      code,
      client_id: HA_OAUTH_CLIENT_ID,
    });
    if (!tokens.refresh_token) {
      return { success: false, error: "Home Assistant didn't return a refresh token." };
    }
    await RefreshToken.set(tokens.refresh_token);
    await ServerBaseUrl.set(serverBaseUrl);
    AccessToken.set(tokens.access_token, tokens.expires_in);
    return { success: true };
  } catch {
    return { success: false, error: "Couldn't complete sign-in with Home Assistant." };
  }
}

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Single-flight: concurrent callers (e.g. several 401s at once) share one
 * in-flight refresh instead of each firing their own — the "ten concurrent
 * 401s -> one refresh" rule from Part 2.
 */
export function refreshAccessToken(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = doRefresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function doRefresh(): Promise<boolean> {
  const [serverBaseUrl, refreshToken] = await Promise.all([
    ServerBaseUrl.get(),
    RefreshToken.get(),
  ]);
  if (!serverBaseUrl || !refreshToken) return false;

  try {
    const tokens = await exchangeToken(serverBaseUrl, {
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: HA_OAUTH_CLIENT_ID,
    });
    AccessToken.set(tokens.access_token, tokens.expires_in);
    if (tokens.refresh_token) {
      await RefreshToken.set(tokens.refresh_token);
    }
    return true;
  } catch {
    await clearSession();
    return false;
  }
}
