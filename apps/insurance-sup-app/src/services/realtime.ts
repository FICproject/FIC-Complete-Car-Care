import { getWsBaseUrl } from '../config';

type EventHandler = (data?: any, raw?: any) => void;
type ResyncHandler = () => void;

const PING_INTERVAL_MS = 25000;
const INITIAL_RETRY_MS = 1500;
const MAX_RETRY_MS = 30000;

class InsuranceRealtimeClient {
  private ws: WebSocket | null = null;
  private token: string | null = null;
  private shouldConnect = false;
  private retryMs = INITIAL_RETRY_MS;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private listeners = new Map<string, Set<EventHandler>>();
  private resyncListeners = new Set<ResyncHandler>();
  private hasConnectedOnce = false;
  public connected = false;

  subscribe(eventName: string, handler: EventHandler): () => void {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName)!.add(handler);
    return () => {
      const set = this.listeners.get(eventName);
      if (set) {
        set.delete(handler);
        if (set.size === 0) this.listeners.delete(eventName);
      }
    };
  }

  onResync(handler: ResyncHandler): () => void {
    this.resyncListeners.add(handler);
    return () => {
      this.resyncListeners.delete(handler);
    };
  }

  private emitLocal(eventName: string, data?: any, raw?: any): void {
    const handlers = this.listeners.get(eventName);
    if (!handlers) return;
    handlers.forEach((fn) => {
      try {
        fn(data, raw);
      } catch {
        // isolate subscriber errors
      }
    });
  }

  private triggerResync(): void {
    this.resyncListeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // isolate resync errors
      }
    });
  }

  connect(token?: string | null): void {
    if (token !== undefined) {
      this.token = token || null;
    }
    if (!this.token) return;
    this.shouldConnect = true;
    this.clearTimers();

    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      if (this.ws.readyState === WebSocket.OPEN && this.token) {
        try {
          this.ws.send(JSON.stringify({ type: 'auth', token: this.token }));
        } catch {
          // ignore
        }
      }
      return;
    }

    const base = getWsBaseUrl();
    const url = `${base}?token=${encodeURIComponent(this.token)}`;

    try {
      const socket = new WebSocket(url);
      this.ws = socket;

      socket.onopen = () => {
        this.connected = true;
        this.retryMs = INITIAL_RETRY_MS;
        this.startHeartbeat();
        if (this.token) {
          try {
            socket.send(JSON.stringify({ type: 'auth', token: this.token }));
          } catch {
            // ignore
          }
        }
        if (this.hasConnectedOnce) {
          this.triggerResync();
        }
        this.hasConnectedOnce = true;
      };

      socket.onmessage = (evt: any) => {
        try {
          const msg = JSON.parse(evt.data);
          if (!msg || typeof msg !== 'object' || !msg.event) return;
          this.emitLocal(msg.event, msg.data, msg);
          this.emitLocal('*', msg.data, msg);
        } catch {
          // ignore malformed frames
        }
      };

      socket.onerror = () => {
        // handled by onclose reconnect
      };

      socket.onclose = () => {
        this.connected = false;
        this.stopHeartbeat();
        this.ws = null;
        if (this.shouldConnect && this.token) {
          this.scheduleReconnect();
        }
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  updateToken(token?: string | null): void {
    this.token = token || null;
    if (!this.token) {
      this.disconnect();
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ type: 'auth', token: this.token }));
      } catch {
        // ignore
      }
      return;
    }
    this.connect(this.token);
  }

  reconnect(): void {
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.connect(this.token);
  }

  disconnect(): void {
    this.shouldConnect = false;
    this.connected = false;
    this.hasConnectedOnce = false;
    this.clearTimers();
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.pingTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        try {
          this.ws.send(JSON.stringify({ type: 'ping' }));
        } catch {
          // ignore
        }
      }
    }, PING_INTERVAL_MS);
  }

  private stopHeartbeat(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    const delay = this.retryMs;
    this.retryMs = Math.min(MAX_RETRY_MS, Math.round(this.retryMs * 1.6));
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.shouldConnect && this.token) {
        this.connect(this.token);
      }
    }, delay);
  }

  private clearTimers(): void {
    this.stopHeartbeat();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
}

export const insuranceRealtime = new InsuranceRealtimeClient();
export default insuranceRealtime;
