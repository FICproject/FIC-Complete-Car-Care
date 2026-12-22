import { getAuthToken, getWsBaseUrl } from './api';

const PING_INTERVAL_MS = 25000;
const INITIAL_RETRY_MS = 1500;
const MAX_RETRY_MS = 30000;

class MobileRealtimeClient {
  constructor() {
    this.ws = null;
    this.connected = false;
    this.token = null;
    this.shouldConnect = false;
    this.retryMs = INITIAL_RETRY_MS;
    this.reconnectTimer = null;
    this.pingTimer = null;
    this.listeners = new Map(); // event -> Set<fn>
    this.resyncListeners = new Set();
    this.hasConnectedOnce = false;
  }

  subscribe(eventName, handler) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName).add(handler);
    return () => {
      const set = this.listeners.get(eventName);
      if (set) {
        set.delete(handler);
        if (set.size === 0) this.listeners.delete(eventName);
      }
    };
  }

  onResync(handler) {
    this.resyncListeners.add(handler);
    return () => {
      this.resyncListeners.delete(handler);
    };
  }

  emitLocal(eventName, payload) {
    const handlers = this.listeners.get(eventName);
    if (handlers) {
      handlers.forEach((fn) => {
        try {
          fn(payload);
        } catch {
          // isolate subscriber failures
        }
      });
    }
  }

  triggerResync() {
    this.resyncListeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // isolate resync failures
      }
    });
  }

  connect(token = null) {
    this.token = token !== null ? token : getAuthToken();
    this.shouldConnect = true;
    this._clearTimers();

    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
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
    const url = this.token ? `${base}?token=${encodeURIComponent(this.token)}` : base;

    try {
      const socket = new WebSocket(url);
      this.ws = socket;

      socket.onopen = () => {
        this.connected = true;
        this.retryMs = INITIAL_RETRY_MS;
        this._startHeartbeat();
        if (this.hasConnectedOnce) {
          this.triggerResync();
        }
        this.hasConnectedOnce = true;
        if (this.token) {
          try {
            socket.send(JSON.stringify({ type: 'auth', token: this.token }));
          } catch {
            // ignore
          }
        }
      };

      socket.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (!msg || typeof msg !== 'object') return;
          if (msg.event) {
            this.emitLocal(msg.event, msg.data);
            this.emitLocal('*', msg);
          }
        } catch {
          // ignore malformed payload
        }
      };

      socket.onerror = () => {
        // handled by onclose reconnect
      };

      socket.onclose = () => {
        this.connected = false;
        this._stopHeartbeat();
        this.ws = null;
        if (this.shouldConnect) {
          this._scheduleReconnect();
        }
      };
    } catch {
      this._scheduleReconnect();
    }
  }

  updateToken(token) {
    this.token = token || null;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      if (this.token) {
        try {
          this.ws.send(JSON.stringify({ type: 'auth', token: this.token }));
        } catch {
          // ignore
        }
      } else {
        this.reconnect();
      }
      return;
    }
    this.connect(this.token);
  }

  reconnect() {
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

  disconnect() {
    this.shouldConnect = false;
    this.connected = false;
    this._clearTimers();
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }

  _startHeartbeat() {
    this._stopHeartbeat();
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

  _stopHeartbeat() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  _scheduleReconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    const delay = this.retryMs;
    this.retryMs = Math.min(MAX_RETRY_MS, Math.round(this.retryMs * 1.6));
    this.reconnectTimer = setTimeout(() => {
      if (this.shouldConnect) {
        this.connect(this.token);
      }
    }, delay);
  }

  _clearTimers() {
    this._stopHeartbeat();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
}

export const realtimeClient = new MobileRealtimeClient();
export default realtimeClient;
