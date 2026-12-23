/**
 * Shared native WebSocket real-time client for CCCP web portals
 * (Admin, Service Supervisor, Insurance Supervisor, and Admin Ops app).
 * Connects to /ws on the same host with automatic reconnect & focus resync.
 */

class PortalRealtimeClient {
  constructor() {
    this.ws = null;
    this.token = '';
    this.listeners = new Map();
    this.resyncListeners = new Set();
    this.reconnectTimer = null;
    this.pingTimer = null;
    this.reconnectAttempt = 0;
    this.manuallyClosed = false;
    this.lifecycleBound = false;
  }

  buildUrl(token) {
    const envWs = typeof import.meta !== 'undefined' ? String(import.meta.env?.VITE_WS_URL || '').trim() : '';
    const envApi = typeof import.meta !== 'undefined' ? String(import.meta.env?.VITE_API_URL || '').trim() : '';
    let base = '';
    if (envWs) {
      base = envWs.replace(/\/+$/, '');
      if (!base.endsWith('/ws')) base += '/ws';
    } else if (/\.vercel\.app$/i.test(window.location.hostname)) {
      const origin = envApi
        ? envApi.replace(/\/api(\/v1)?\/?$/i, '').replace(/\/+$/, '')
        : 'https://fic-complete-car-care.onrender.com';
      base = `${origin.replace(/^http/i, 'ws')}/ws`;
    } else {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      base = `${proto}//${window.location.host}/ws`;
    }
    return token ? `${base}?token=${encodeURIComponent(token)}` : base;
  }

  readStoredToken() {
    try {
      return window.localStorage.getItem('fic_token') || '';
    } catch {
      return '';
    }
  }

  emitResync() {
    this.resyncListeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // isolate resync errors
      }
    });
  }

  bindLifecycle() {
    if (this.lifecycleBound || typeof window === 'undefined') return;
    this.lifecycleBound = true;
    const handleFocus = () => {
      const activeToken = this.token || this.readStoredToken();
      if (activeToken && (!this.ws || this.ws.readyState !== WebSocket.OPEN)) {
        this.connect(activeToken);
      }
      if (activeToken) this.emitResync();
    };
    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleFocus);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') handleFocus();
    });
  }

  connect(token) {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    this.bindLifecycle();
    this.manuallyClosed = false;
    const nextToken = token !== undefined ? token || '' : this.token || this.readStoredToken();
    this.token = nextToken;
    if (!this.token) return;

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

    try {
      this.ws = new WebSocket(this.buildUrl(this.token));
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      const wasReconnect = this.reconnectAttempt > 0;
      this.reconnectAttempt = 0;
      this.startPing();
      if (this.token) {
        try {
          this.ws.send(JSON.stringify({ type: 'auth', token: this.token }));
        } catch {
          // ignore
        }
      }
      if (wasReconnect) {
        this.emitResync();
      }
    };

    this.ws.onmessage = (evt) => {
      let msg;
      try {
        msg = JSON.parse(evt.data);
      } catch {
        return;
      }
      if (!msg?.event) return;
      const set = this.listeners.get(msg.event);
      if (set) {
        set.forEach((cb) => {
          try {
            cb(msg.data, msg);
          } catch {
            // isolate subscriber errors
          }
        });
      }
      const wildcard = this.listeners.get('*');
      if (wildcard) {
        wildcard.forEach((cb) => {
          try {
            cb(msg.event, msg.data, msg);
          } catch {
            // isolate subscriber errors
          }
        });
      }
    };

    this.ws.onclose = () => {
      this.stopPing();
      this.ws = null;
      if (!this.manuallyClosed && this.token) {
        this.scheduleReconnect();
      }
    };

    this.ws.onerror = () => {
      try {
        this.ws?.close();
      } catch {
        // ignore
      }
    };
  }

  startPing() {
    this.stopPing();
    this.pingTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        try {
          this.ws.send(JSON.stringify({ type: 'ping' }));
        } catch {
          // ignore
        }
      }
    }, 25000);
  }

  stopPing() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  scheduleReconnect() {
    if (this.reconnectTimer || this.manuallyClosed || !this.token) return;
    const delay = Math.min(15000, 1000 * Math.pow(1.6, this.reconnectAttempt));
    this.reconnectAttempt += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect(this.token);
    }, delay);
  }

  updateToken(token = '') {
    this.token = token || '';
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
    } else {
      this.connect(this.token);
    }
  }

  subscribe(eventName, callback) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName).add(callback);
    return () => {
      const set = this.listeners.get(eventName);
      if (set) set.delete(callback);
    };
  }

  onResync(callback) {
    this.resyncListeners.add(callback);
    return () => {
      this.resyncListeners.delete(callback);
    };
  }

  disconnect() {
    this.manuallyClosed = true;
    this.stopPing();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      const socket = this.ws;
      this.ws = null;
      try {
        if (socket.readyState === WebSocket.CONNECTING) {
          socket.onopen = () => {
            try { socket.close(); } catch { /* ignore */ }
          };
          socket.onerror = null;
          socket.onclose = null;
          socket.onmessage = null;
        } else if (socket.readyState === WebSocket.OPEN) {
          socket.close();
        }
      } catch {
        // ignore
      }
    }
  }
}

export const portalRealtime = new PortalRealtimeClient();
export default portalRealtime;
