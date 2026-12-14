import 'dotenv/config';
import path from 'path';
import fs from 'fs';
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
import storeRoutes from './routes/store.js';
import { offlineDemoMiddleware } from './offlineDemoRouter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../../..');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));

app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, message: 'FIC CCCP API is healthy', data: { timestamp: new Date().toISOString() } });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', offlineDemoMiddleware);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1', bookingsRoutes);
app.use('/api/v1', insuranceRoutes);
app.use('/api/v1', storeRoutes);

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
  { mount: '/admin-portal', dir: 'websites/admin', name: 'Main Admin Portal', desc: 'Platform governance, onboarding, franchises, catalog, settlements & audit logs' },
  { mount: '/service-sup-portal', dir: 'websites/service_sup', name: 'Service Supervisor Portal', desc: 'Bookings SLA, QC photo approvals, customer queries & procurement store' },
  { mount: '/insurance-sup-portal', dir: 'websites/insurance_sup', name: 'Insurance Supervisor Portal', desc: 'OTP verification queue, policy vault, claims, referrals & IDV advisor tool' },
];

// Portal Hub directory page listing all 6 live websites on port 3000
app.get('/portals', (req, res) => {
  const cards = [
    { mount: '/', name: 'Customer Website & Portal', desc: 'Public landing page, service catalog, service centers, booking, vehicles, insurance & emergency care' },
    ...SUB_PORTALS,
  ]
    .map(
      (p) => `
      <a href="${p.mount}" class="card">
        <div class="title">${p.name}</div>
        <div class="desc">${p.desc}</div>
        <div class="path">${p.mount}</div>
      </a>`
    )
    .join('');

  res.type('html').send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>FIC CCCP — All Websites Directory</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0B2545; color: #F8FAFC; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 32px 16px; box-sizing: border-box; }
    .wrap { max-width: 980px; width: 100%; }
    h1 { margin: 0 0 8px; font-size: 28px; }
    p { margin: 0 0 28px; color: #CBD5E1; font-size: 15px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap: 16px; }
    .card { display: block; text-decoration: none; background: #FFFFFF; color: #0F172A; border-radius: 14px; padding: 20px; border: 1px solid #E2E8F0; transition: transform .15s ease, box-shadow .15s ease; }
    .card:hover { transform: translateY(-3px); box-shadow: 0 12px 24px rgba(0,0,0,.22); }
    .title { font-weight: 700; font-size: 17px; color: #0B2545; margin-bottom: 6px; }
    .desc { font-size: 13px; color: #475569; line-height: 1.45; margin-bottom: 12px; }
    .path { font-family: ui-monospace, monospace; font-size: 12px; color: #D97706; font-weight: 600; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>FIC Complete Car Care Project (FIC CCCP)</h1>
    <p>All 6 websites are running together on Port ${PORT}. Select any portal below:</p>
    <div class="grid">${cards}</div>
  </div>
</body>
</html>`);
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
    return res.status(503).send(`${portal.name} is not built yet. Run npm run build.`);
  });
}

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
  return res.status(503).send('Customer portal is not built yet. Run npm run build.');
});

async function start() {
  const connected = await connectDB();
  if (connected) {
    await seedDatabaseIfEmpty();
  }
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[FIC CCCP] All 6 websites & API running on http://0.0.0.0:${PORT}`);
    console.log(`  - Portal Directory:    http://0.0.0.0:${PORT}/portals`);
    console.log(`  - Customer Website:    http://0.0.0.0:${PORT}/`);
    for (const p of SUB_PORTALS) {
      console.log(`  - ${p.name}: http://0.0.0.0:${PORT}${p.mount}`);
    }
  });
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`[API] Port ${PORT} is already in use.`);
      process.exit(0);
    }
    throw err;
  });
}

start().catch((err) => {
  console.error('[API] Failed to start:', err);
  process.exit(1);
});
