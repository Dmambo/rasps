import NetInfo from "@react-native-community/netinfo";

import { refreshAccessToken } from "./oauth";
import { AccessToken, ServerBaseUrl } from "./tokenStore";
import { useConnectionStore } from "./connectionStore";

type ResultMessage = {
  id: number;
  type: "result";
  success: boolean;
  result?: unknown;
  error?: { code: string; message: string };
};
type EventMessage = { id: number; type: "event"; event: unknown };
type IncomingMessage =
  | { type: "auth_required" }
  | { type: "auth_ok" }
  | { type: "auth_invalid"; message?: string }
  | { type: "pong"; id: number }
  | ResultMessage
  | EventMessage;

// Part 3: backoff 1·2·4·8·16·30·30s, +/-20% jitter.
const BACKOFF_STEPS_MS = [1000, 2000, 4000, 8000, 16000, 30000, 30000];
const PING_INTERVAL_MS = 20_000;

function withJitter(ms: number): number {
  const jitter = ms * 0.2;
  return ms + (Math.random() * 2 - 1) * jitter;
}

/**
 * The Home Assistant WebSocket client. Part 3 of the flow prompt calls this
 * and the automation translation layer the two places the app is won or lost —
 * this is the connection half: auth handshake, one in-flight command per id,
 * single-flight refresh on auth_invalid, and silent backoff reconnect that
 * never surfaces a modal or signs the user out just because the network blipped.
 */
class HaSocket {
  private ws: WebSocket | null = null;
  private nextId = 1;
  private pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
  private eventSubscribers = new Map<number, (event: unknown) => void>();
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private authInvalidOnce = false;
  private stopped = true;
  private netInfoUnsubscribe: (() => void) | null = null;

  /** Set by the data layer (Part 4) to redo the boot sequence after (re)auth. */
  onAuthenticated: (() => void) | null = null;

  async connect(): Promise<void> {
    this.stopped = false;
    this.authInvalidOnce = false;
    this.reconnectAttempt = 0;
    const baseUrl = await ServerBaseUrl.get();
    if (!baseUrl) {
      useConnectionStore.getState().setState("signed_out");
      return;
    }
    this.openSocket(baseUrl);

    if (!this.netInfoUnsubscribe) {
      this.netInfoUnsubscribe = NetInfo.addEventListener((state) => {
        if (state.isConnected && useConnectionStore.getState().state === "reconnecting") {
          this.clearReconnectTimer();
          this.reconnectAttempt = 0;
          void ServerBaseUrl.get().then((url) => url && this.openSocket(url));
        }
      });
    }
  }

  close(): void {
    this.stopped = true;
    this.clearReconnectTimer();
    this.clearPingTimer();
    this.netInfoUnsubscribe?.();
    this.netInfoUnsubscribe = null;
    this.ws?.close();
    this.ws = null;
    this.rejectAllPending(new Error("Connection closed"));
  }

  /** Sends a command; resolves with `result` on success, rejects with the HA error message. */
  send<T = unknown>(payload: Record<string, unknown>): Promise<T> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error("Not connected"));
    }
    const id = this.nextId++;
    this.ws.send(JSON.stringify({ id, ...payload }));
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
    });
  }

  /** Registers `subscribe_events`; returns an unsubscribe function. */
  async subscribeEvents(eventType: string, handler: (event: unknown) => void): Promise<() => void> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error("Not connected");
    }
    const id = this.nextId++;
    this.ws.send(JSON.stringify({ id, type: "subscribe_events", event_type: eventType }));
    await new Promise<unknown>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
    this.eventSubscribers.set(id, handler);
    return () => {
      this.eventSubscribers.delete(id);
      void this.send({ type: "unsubscribe_events", subscription: id }).catch(() => {});
    };
  }

  private wsUrl(baseUrl: string): string {
    return `${baseUrl.replace(/^http/, "ws")}/api/websocket`;
  }

  private openSocket(baseUrl: string): void {
    useConnectionStore
      .getState()
      .setState(this.reconnectAttempt > 0 ? "reconnecting" : "connecting");

    const ws = new WebSocket(this.wsUrl(baseUrl));
    this.ws = ws;

    ws.onmessage = (event) => {
      void this.handleMessage(JSON.parse(event.data as string));
    };
    ws.onclose = () => this.handleClose(baseUrl);
    ws.onerror = () => {
      /* onclose always follows onerror for WebSocket; nothing extra to do here */
    };
  }

  private async handleMessage(msg: IncomingMessage): Promise<void> {
    switch (msg.type) {
      case "auth_required": {
        let token = AccessToken.get();
        if (!token || AccessToken.isNearExpiry()) {
          const refreshed = await refreshAccessToken();
          if (!refreshed) {
            this.signOut();
            return;
          }
          token = AccessToken.get();
        }
        this.ws?.send(JSON.stringify({ type: "auth", access_token: token }));
        return;
      }
      case "auth_ok": {
        this.reconnectAttempt = 0;
        this.authInvalidOnce = false;
        useConnectionStore.getState().setState("connected");
        this.startPingLoop();
        this.onAuthenticated?.();
        return;
      }
      case "auth_invalid": {
        // HA closes the socket right after this; onclose drives the retry.
        if (this.authInvalidOnce) {
          this.signOut();
          return;
        }
        this.authInvalidOnce = true;
        const refreshed = await refreshAccessToken();
        if (!refreshed) this.signOut();
        return;
      }
      case "pong":
        return; // RTT handled inline in startPingLoop.
      case "result": {
        const pending = this.pending.get(msg.id);
        if (!pending) return;
        this.pending.delete(msg.id);
        if (msg.success) pending.resolve(msg.result);
        else pending.reject(new Error(msg.error?.message ?? "Unknown error"));
        return;
      }
      case "event": {
        this.eventSubscribers.get(msg.id)?.(msg.event);
        return;
      }
    }
  }

  private handleClose(baseUrl: string): void {
    this.clearPingTimer();
    this.rejectAllPending(new Error("Connection closed"));
    if (this.stopped) return;

    useConnectionStore.getState().setState("reconnecting");
    const step = BACKOFF_STEPS_MS[Math.min(this.reconnectAttempt, BACKOFF_STEPS_MS.length - 1)];
    this.reconnectAttempt++;
    this.reconnectTimer = setTimeout(() => {
      if (!this.stopped) this.openSocket(baseUrl);
    }, withJitter(step));
  }

  private startPingLoop(): void {
    this.clearPingTimer();
    this.pingTimer = setInterval(() => {
      const sentAt = Date.now();
      void this.send({ type: "ping" })
        .then(() => useConnectionStore.getState().setRtt(Date.now() - sentAt))
        .catch(() => {});
    }, PING_INTERVAL_MS);
  }

  private clearPingTimer(): void {
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.pingTimer = null;
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }

  private rejectAllPending(error: Error): void {
    for (const { reject } of this.pending.values()) reject(error);
    this.pending.clear();
  }

  private signOut(): void {
    this.close();
    useConnectionStore.getState().setState("signed_out");
  }
}

export const haSocket = new HaSocket();
