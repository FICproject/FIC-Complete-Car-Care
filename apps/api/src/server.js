import 'dotenv/config';
import path from 'path';
import fs from 'fs';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { connectDB } from './config/db.js';
import { seedDatabaseIfEmpty } from './seed.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import bookingsRoutes from './routes/bookings.js';
import insuranceRoutes from './routes/insurance.js';
import insuranceDailyReportsRoutes from './routes/insuranceDailyReports.js';
import storeRoutes from './routes/store.js';
import membershipsRoutes from './routes/memberships.js';
import supportChatRoutes from './routes/supportChat.js';
import franchiseRoutes from './routes/franchise.js';
import emergencyRoutes from './routes/emergency.js';
import notificationsRoutes from './routes/notifications.js';
import servicesRoutes from './routes/services.js';
import { offlineDemoMiddleware } from './offlineDemoRouter.js';
import { attachRealtimeServer } from './services/realtime.js';
import { startNotificationScheduler } from './services/notificationScheduler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../../..');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

const ALLOWED_ORIGINS = new Set(
  [
    process.env.APP_BASE_URL,
    ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : []),
  ]
    .map((o) => String(o || '').trim().replace(/\/+$/, ''))
    .filter(Boolean)
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalized = origin.trim().replace(/\/+$/, '');
      if (ALLOWED_ORIGINS.has(normalized)) return callback(null, true);
      try {
        const parsed = new URL(normalized);
        if (
          parsed.hostname === 'localhost' ||
          parsed.hostname === '127.0.0.1' ||
          parsed.hostname.endsWith('.vercel.app')
        ) {
          return callback(null, true);
        }
      } catch {
        // reject malformed origin
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

function createRateLimiter({ windowMs, max }) {
  const buckets = new Map();
  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    let entry = buckets.get(key);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again in a minute.',
        data: null,
      });
    }
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) {
        if (now > v.resetAt) buckets.delete(k);
      }
    }
    return next();
  };
}

const authLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 30 });
const publicFormLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 20 });

app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));
app.use(morgan('dev'));

app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, message: 'FIC CCCP API is healthy', data: { timestamp: new Date().toISOString() } });
});

app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/check-availability', authLimiter);
app.use('/api/v1/public/insurance-quote', publicFormLimiter);
app.use('/api/v1/public/insurance-apply', publicFormLimiter);
app.use('/api/v1/public/insurance-applications', publicFormLimiter);
app.post('/api/v1/emergency-bookings', publicFormLimiter);

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', offlineDemoMiddleware);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/franchise', franchiseRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1/services', servicesRoutes);
app.use('/api/v1', emergencyRoutes);
app.use('/api/v1', bookingsRoutes);
app.use('/api/v1', insuranceRoutes);
app.use('/api/v1/insurance/daily-reports', insuranceDailyReportsRoutes);
app.use('/api/insurance/daily-reports', insuranceDailyReportsRoutes);
app.use('/api/v1', storeRoutes);
app.use('/api/v1', membershipsRoutes);
app.use('/api/support-chat', supportChatRoutes);
app.use('/api/v1/support-chat', supportChatRoutes);

app.use('/api', (err, req, res, next) => {
  if (
    err?.name === 'MongooseError' ||
    err?.name === 'MongoNetworkError' ||
    err?.message?.includes('buffering timed out') ||
    err?.message?.includes('before initial connection is complete')
  ) {
    console.warn('[API] Database offline — returning fallback response');
    if (req.method === 'GET') {
      return res.json({ success: true, message: 'Database offline fallback', data: [] });
    }
    return res.status(503).json({ success: false, message: 'Service temporarily unavailable (database offline)', data: null });
  }
  next(err);
});

const SUB_PORTALS = [
  { mount: '/franchise-portal', dir: 'websites/franchise_owner', name: 'Franchise Owner Portal', desc: 'Garage operations, bookings, technicians, inventory, billing & analytics' },
  { mount: '/technician-portal', dir: 'websites/technician', name: 'Technician Portal', desc: 'Assigned service jobs, schedules, earnings, reviews & insurance referrals' },
  { mount: '/admin-portal', dir: 'websites/admin', name: 'Admin & Supervisors Portal', desc: 'Unified portal for Main Admin, Service Supervisor & Insurance Supervisor' },
];

const ALL_PORTAL_DIRS = ['websites/customer', ...SUB_PORTALS.map((p) => p.dir)];
let buildInProgress = false;

function ensurePortalsBuilt() {
  if (buildInProgress) return;
  const missing = ALL_PORTAL_DIRS.filter(
    (dir) => !fs.existsSync(path.join(ROOT_DIR, dir, 'dist', 'index.html'))
  );
  if (missing.length === 0) return;

  buildInProgress = true;
  console.log(`[FIC CCCP] Missing build artifacts (${missing.length} portals). Running background build...`);
  const child = spawn('npm', ['run', 'build'], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    shell: false,
  });
  child.on('exit', (code) => {
    buildInProgress = false;
    if (code === 0) {
      console.log('[FIC CCCP] Background portal build completed successfully.');
    } else {
      console.error(`[FIC CCCP] Background portal build exited with code ${code}`);
    }
  });
  child.on('error', (err) => {
    buildInProgress = false;
    console.error('[FIC CCCP] Background portal build failed:', err.message);
  });
}

function renderBuildingPage(portalName) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="refresh" content="3" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Preparing ${portalName}...</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #F8FAFC; color: #0F172A; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; }
    .box { max-width: 420px; width: 100%; background: #FFF; border: 1px solid #E2E8F0; border-radius: 16px; padding: 28px; text-align: center; box-shadow: 0 8px 24px rgba(15,23,42,.06); }
    h1 { margin: 0 0 8px; font-size: 18px; color: #0F294A; }
    p { margin: 0; font-size: 13px; color: #475569; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="box">
    <h1>Preparing ${portalName}</h1>
    <p>Building frontend assets after cold start. This page will automatically refresh in a few seconds.</p>
  </div>
</body>
</html>`;
}

// Return JSON 404 for any unmatched API path instead of SPA HTML
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found', data: null });
});

// Mount each sub-portal static bundle + SPA fallback
for (const portal of SUB_PORTALS) {
  const distDir = path.join(ROOT_DIR, portal.dir, 'dist');
  app.use(portal.mount, express.static(distDir, { index: false }));
  app.get([portal.mount, `${portal.mount}/*`], (req, res) => {
    const indexPath = path.join(distDir, 'index.html');
    if (fs.existsSync(indexPath)) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      return res.sendFile(indexPath);
    }
    ensurePortalsBuilt();
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).type('html').send(renderBuildingPage(portal.name));
  });
}

// Serve uploaded files (service images, supporting documents, etc.)
const uploadsDir = path.join(ROOT_DIR, 'apps/api/uploads');
fs.mkdirSync(uploadsDir, { recursive: true });
app.use(
  '/uploads',
  express.static(uploadsDir, {
    setHeaders(res, filePath) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      const ext = path.extname(filePath).toLowerCase();
      if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
        res.setHeader('Content-Disposition', 'attachment');
      }
    },
  })
);

// Serve shared public assets (logos/backgrounds referenced via root-relative URLs)
app.use(express.static(path.join(ROOT_DIR, 'websites/franchise_owner/public')));
app.use(express.static(path.join(ROOT_DIR, 'websites/technician/public')));

// Serve flagship Customer Website at root /
const customerDist = path.join(ROOT_DIR, 'websites/customer/dist');
app.use(express.static(customerDist, { index: false }));
app.get('*', (req, res) => {
  const indexPath = path.join(customerDist, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    return res.sendFile(indexPath);
  }
  ensurePortalsBuilt();
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).type('html').send(renderBuildingPage('FIC CCCP Customer Portal'));
});

function start() {
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[FIC CCCP] All 4 portals & API running on http://0.0.0.0:${PORT}`);
    console.log(`  - Customer Website:            http://0.0.0.0:${PORT}/`);
    for (const p of SUB_PORTALS) {
      console.log(`  - ${p.name}: http://0.0.0.0:${PORT}${p.mount}`);
    }
    ensurePortalsBuilt();
    connectDB()
      .then((connected) => {
        if (connected) {
          startNotificationScheduler();
          return seedDatabaseIfEmpty();
        }
      })
      .catch((err) => {
        console.warn('[DB] Startup connection check error:', err.message);
      });
  });

  attachRealtimeServer(server);
  console.log(`  - Real-time WebSocket:         ws://0.0.0.0:${PORT}/ws`);

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`[API] Port ${PORT} is already in use.`);
      process.exit(0);
    }
    throw err;
  });
}

start();
