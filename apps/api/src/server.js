import 'dotenv/config';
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
import franchiseRoutes from './routes/franchise.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));

app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, message: 'FIC CCCP API is healthy', data: { timestamp: new Date().toISOString() } });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1', bookingsRoutes);
app.use('/api/v1', insuranceRoutes);
app.use('/api/v1', storeRoutes);
app.use('/api/v1/franchise', franchiseRoutes);

async function start() {
  await connectDB();
  await seedDatabaseIfEmpty();
  const server = app.listen(PORT, () => {
    console.log(`[API] FIC CCCP Server running on http://localhost:${PORT}`);
  });
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`[API] Port ${PORT} is already in use (API server is already running).`);
      process.exit(0);
    }
    throw err;
  });
}

start().catch((err) => {
  console.error('[API] Failed to start:', err);
  process.exit(1);
});
