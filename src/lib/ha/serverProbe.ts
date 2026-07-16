export type ServerProbeResult =
  | { ok: true; baseUrl: string }
  | { ok: false; reason: "dns" | "timeout" | "refused"; message: string };

const PROBE_TIMEOUT_MS = 8000;

/**
 * Normalizes user input into a base URL. Accepts a bare host, homeassistant.local,
 * host:port, or a full URL — per Part 2 of the flow prompt.
 */
export function normalizeServerInput(input: string): string {
  const trimmed = input.trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  // No explicit port and not already host:port -> assume HA's default port.
  const hasPort = /:\d+$/.test(trimmed);
  return `http://${trimmed}${hasPort ? "" : ":8123"}`;
}

/**
 * Probes GET /api/ — a 401 counts as success (the server exists and is asking
 * for auth). RN's fetch doesn't expose OS-level error codes (ENOTFOUND/ECONNREFUSED)
 * uniformly across platforms, so DNS-vs-refused below is a best-effort match on
 * the native error message text, not a guarantee — treat it as a strong hint,
 * with a timeout always reported precisely (that one we control ourselves).
 */
export async function probeServer(input: string): Promise<ServerProbeResult> {
  const baseUrl = normalizeServerInput(input);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl}/api/`, { signal: controller.signal });
    if (response.status === 401 || response.ok) {
      return { ok: true, baseUrl };
    }
    return {
      ok: false,
      reason: "refused",
      message: "Something answered, but it isn't Home Assistant.",
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return {
        ok: false,
        reason: "timeout",
        message: "Found the address but got no answer. Is Home Assistant running?",
      };
    }
    const text = error instanceof Error ? error.message : String(error);
    if (/could not be found|unable to resolve host|nodename nor servname/i.test(text)) {
      return {
        ok: false,
        reason: "dns",
        message: "Couldn't find that address. Check the name, or use the IP.",
      };
    }
    return {
      ok: false,
      reason: "refused",
      message: "Something answered, but it isn't Home Assistant.",
    };
  } finally {
    clearTimeout(timeout);
  }
}
