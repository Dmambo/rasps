import { useCallback, useEffect, useRef, useState } from "react";
import { NativeModules } from "react-native";
import Zeroconf from "react-native-zeroconf";

export type DiscoveredServer = {
  name: string;
  host: string;
  port: number;
};

const SCAN_WINDOW_MS = 6000;

function stopSilently(zeroconf: Zeroconf | null) {
  try {
    zeroconf?.stop();
  } catch {
    // Native module missing/unlinked — nothing to stop.
  }
}

/**
 * mDNS browse for `_home-assistant._tcp.local` per Part 2. Finding zero is not
 * an error — it's the normal signal to fall through to manual entry. This needs
 * the custom dev client (Bonjour/NSD entitlements aren't available in Expo Go),
 * *and* a native rebuild after this module was added — until then RNZeroconf's
 * native side is absent and every call into it throws, which we treat the same
 * as "found nothing" rather than crashing the screen.
 */
export function useHaDiscovery() {
  const [servers, setServers] = useState<DiscoveredServer[]>([]);
  const [scanning, setScanning] = useState(true);
  const zeroconfRef = useRef<Zeroconf | null>(null);

  const rescan = useCallback(() => {
    stopSilently(zeroconfRef.current);
    setServers([]);
    setScanning(true);

    if (!NativeModules.RNZeroconf) {
      setScanning(false);
      return;
    }

    const zeroconf = new Zeroconf();
    zeroconfRef.current = zeroconf;

    zeroconf.on("resolved", (service) => {
      if (!service?.host) return;
      setServers((prev) => {
        if (prev.some((s) => s.name === service.name)) return prev;
        return [...prev, { name: service.name, host: service.host, port: service.port }];
      });
    });
    zeroconf.on("error", () => setScanning(false));

    try {
      zeroconf.scan("home-assistant", "tcp", "local.");
    } catch {
      // Native module unavailable (e.g. still running in Expo Go) — treat as
      // "found nothing", the same non-error fallthrough as a real empty scan.
      setScanning(false);
      return;
    }

    const timer = setTimeout(() => {
      stopSilently(zeroconf);
      setScanning(false);
    }, SCAN_WINDOW_MS);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const cleanup = rescan();
    return () => {
      cleanup?.();
      stopSilently(zeroconfRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { servers, scanning, rescan };
}
