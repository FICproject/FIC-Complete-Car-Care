// Native WebSocket client for real-time FIC CCCP synchronization across Customer Website

class RealtimeClient {
  constructor() {
    this.ws = null;
    this.token = null;
    this.listeners = new Set();
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.pingTimer = null;
    this.manuallyClosed = false;
    this.wasConnectedBefore = false;
    this.resyncHandlers = new Set();
  }

  getWsUrl() {
    if (typeof window === 'undefined') return '';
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
    return this.token ? `${base}?token=${encodeURIComponent(this.token)}` : base;
  }

  connect(token) {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    if (token !== undefined) {
      this.token = token || null;
    }
    this.manuallyClosed = false;

    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      if (this.ws.readyState === WebSocket.OPEN && token !== undefined) {
        try {
          this.ws.send(JSON.stringify({ type: 'auth', token: this.token || '' }));
        } catch {
          // ignore
        }
      }
      return;
    }

    const url = this.getWsUrl();
    if (!url) return;

    try {
      this.ws = new WebSocket(url);
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      const isReconnect = this.wasConnectedBefore;
      this.wasConnectedBefore = true;
      this.reconnectAttempts = 0;
      this.startPing();
      if (isReconnect) {
        this.resyncHandlers.forEach((fn) => {
          try {
            fn('reconnect');
          } catch {
            // ignore
          }
        });
      }
    };

    this.ws.onmessage = (evt) => {
      let msg = null;
      try {
        msg = JSON.parse(evt.data);
      } catch {
        return;
      }
      if (!msg || !msg.event || msg.event === 'pong') return;
      this.listeners.forEach((fn) => {
        try {
          fn(msg);
        } catch {
          // ignore
        }
      });
    };

    this.ws.onclose = () => {
      this.stopPing();
      this.ws = null;
      if (!this.manuallyClosed) {
        this.scheduleReconnect();
      }
    };

    this.ws.onerror = () => {
      // onclose will trigger reconnect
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
    if (this.reconnectTimer || this.manuallyClosed) return;
    const delay = Math.min(30000, 1000 * Math.pow(2, this.reconnectAttempts));
    this.reconnectAttempts = Math.min(this.reconnectAttempts + 1, 6);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  updateToken(token) {
    this.token = token || null;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ type: 'auth', token: this.token || '' }));
      } catch {
        // ignore
      }
    } else {
      this.connect(this.token);
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onResync(handler) {
    this.resyncHandlers.add(handler);
    return () => this.resyncHandlers.delete(handler);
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

export const realtimeClient = new RealtimeClient();
