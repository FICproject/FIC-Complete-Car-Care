import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import { URL } from 'url';
import { JWT_SECRET, checkActiveAccountForRealtime } from '../middleware/auth.js';

let wss = null;
// Map of WebSocket -> { userId, role, franchiseId, rooms: Set<string>, isAlive: boolean }
const clients = new Map();

function addClientToRooms(meta) {
  meta.rooms = new Set(['public']);
  if (meta.userId) {
    meta.rooms.add(`user:${meta.userId}`);
    if (meta.role === 'customer') {
      meta.rooms.add(`customer:${meta.userId}`);
    }
    if (meta.role === 'technician') {
      meta.rooms.add(`tech:${meta.userId}`);
    }
  }
  if (meta.role) {
    meta.rooms.add(`role:${meta.role}`);
  }
  if (meta.franchiseId) {
    meta.rooms.add(`franchise:${meta.franchiseId}`);
  }
}

function safeVerifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const userId = String(decoded.userId || decoded.id || decoded._id || '');
    return {
      userId: userId || null,
      role: decoded.role ? String(decoded.role) : null,
      franchiseId: decoded.franchiseId ? String(decoded.franchiseId) : null,
      decoded,
    };
  } catch {
    return null;
  }
}

function demoteSocketToPublic(ws, meta) {
  meta.userId = null;
  meta.role = null;
  meta.franchiseId = null;
  addClientToRooms(meta);
  sendJson(ws, {
    event: 'authenticated',
    authenticated: false,
    timestamp: new Date().toISOString(),
  });
}

function verifySocketAccountStatus(ws, meta, decoded, expectedVersion) {
  checkActiveAccountForRealtime(decoded)
    .then((active) => {
      if (active) return;
      const current = clients.get(ws);
      if (!current || current.authVersion !== expectedVersion) return;
      demoteSocketToPublic(ws, current);
    })
    .catch(() => {});
}

function sendJson(ws, payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // Ignore transient send error on closing socket
    }
  }
}

export function attachRealtimeServer(server) {
  if (wss) return wss;

  wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    try {
      const parsed = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (parsed.pathname !== '/ws') {
        return;
      }
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req, parsed);
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', (ws, _req, parsedUrl) => {
    const queryToken = parsedUrl?.searchParams?.get('token') || '';
    const verified = safeVerifyToken(queryToken);

    const meta = {
      userId: verified?.userId || null,
      role: verified?.role || null,
      franchiseId: verified?.franchiseId || null,
      rooms: new Set(),
      isAlive: true,
      authVersion: 1,
    };
    addClientToRooms(meta);
    clients.set(ws, meta);
    if (verified?.decoded) {
      verifySocketAccountStatus(ws, meta, verified.decoded, meta.authVersion);
    }

    sendJson(ws, {
      event: 'connected',
      authenticated: Boolean(meta.userId),
      userId: meta.userId,
      role: meta.role,
      timestamp: new Date().toISOString(),
    });

    ws.on('pong', () => {
      const current = clients.get(ws);
      if (current) current.isAlive = true;
    });

    ws.on('message', (raw) => {
      let msg = null;
      try {
        msg = JSON.parse(String(raw || ''));
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'ping') {
        sendJson(ws, { event: 'pong', timestamp: new Date().toISOString() });
        return;
      }

      if (msg.type === 'auth') {
        const authInfo = safeVerifyToken(msg.token);
        const current = clients.get(ws);
        if (!current) return;
        current.authVersion = (current.authVersion || 0) + 1;
        if (authInfo && authInfo.userId) {
          const version = current.authVersion;
          current.userId = authInfo.userId;
          current.role = authInfo.role;
          current.franchiseId = authInfo.franchiseId;
          addClientToRooms(current);
          verifySocketAccountStatus(ws, current, authInfo.decoded, version);
          sendJson(ws, {
            event: 'authenticated',
            authenticated: true,
            userId: current.userId,
            role: current.role,
            timestamp: new Date().toISOString(),
          });
        } else {
          demoteSocketToPublic(ws, current);
        }
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
    });

    ws.on('error', () => {
      clients.delete(ws);
    });
  });

  // Heartbeat every 30s to clean up dead sockets
  const heartbeat = setInterval(() => {
    for (const [ws, meta] of clients.entries()) {
      if (!meta.isAlive) {
        clients.delete(ws);
        try {
          ws.terminate();
        } catch {
          // ignore
        }
        continue;
      }
      meta.isAlive = false;
      try {
        ws.ping();
      } catch {
        clients.delete(ws);
      }
    }
  }, 30000);

  if (typeof heartbeat.unref === 'function') {
    heartbeat.unref();
  }

  wss.on('close', () => {
    clearInterval(heartbeat);
    clients.clear();
  });

  return wss;
}

/**
 * Emit a real-time event to scoped rooms.
 * - isPublic: sends to all connected clients (e.g. approved catalog/center/plan updates)
 * - userIds: sends to `user:<id>` and `customer:<id>` and `tech:<id>`
 * - franchiseIds: sends to `franchise:<id>`
 * - roles: sends to `role:<role>` (e.g. ['admin', 'service_sup'])
 */
export function emitRealtimeEvent({
  event,
  data = null,
  userIds = [],
  franchiseIds = [],
  roles = [],
  isPublic = false,
}) {
  if (!wss || !event || clients.size === 0) return;

  const targetRooms = new Set();
  if (isPublic) {
    targetRooms.add('public');
  }
  for (const id of userIds) {
    if (!id) continue;
    const sid = String(id);
    targetRooms.add(`user:${sid}`);
    targetRooms.add(`customer:${sid}`);
    targetRooms.add(`tech:${sid}`);
  }
  for (const fid of franchiseIds) {
    if (!fid) continue;
    targetRooms.add(`franchise:${String(fid)}`);
  }
  for (const role of roles) {
    if (!role) continue;
    targetRooms.add(`role:${String(role)}`);
  }

  if (targetRooms.size === 0) return;

  const payload = JSON.stringify({
    event,
    data,
    timestamp: new Date().toISOString(),
  });

  for (const [ws, meta] of clients.entries()) {
    if (ws.readyState !== WebSocket.OPEN) continue;
    let shouldSend = false;
    for (const room of targetRooms) {
      if (meta.rooms.has(room)) {
        shouldSend = true;
        break;
      }
    }
    if (shouldSend) {
      try {
        ws.send(payload);
      } catch {
        // Ignore transient write errors
      }
    }
  }
}

export function getRealtimeStats() {
  return {
    connected: clients.size,
  };
}
