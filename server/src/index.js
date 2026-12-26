import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/product.routes.js';
import producerRoutes from './routes/producer.routes.js';
import dealerRoutes from './routes/dealer.routes.js';
import promoterRoutes from './routes/promoter.routes.js';
import orderRoutes from './routes/order.routes.js';
import adminRoutes from './routes/admin.routes.js';
import configRoutes from './routes/config.routes.js';
import mediaRoutes from './routes/media.routes.js';
import deliveryRoutes from './routes/delivery.routes.js';
import storageRoutes from './routes/storage.routes.js';
import { initPostgres, isConnected } from './db/pg.js';
import { seedNeonDatabase } from './db/seedCloud.js';
import { isS3Configured, getStorageProviderLabel } from './services/s3Service.js';
import { getAllowedCorsOrigins, isProduction, validateProductionConfig } from './config/env.js';
import {
  securityHeaders,
  apiRateLimiter,
  authRateLimiter,
  orderRateLimiter
} from './middleware/security.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(securityHeaders());

// Strict CORS in production (never '*' unless ALLOW_WILDCARD_CORS=true)
const allowedOrigins = getAllowedCorsOrigins();

app.use(
  cors({
    origin:
      allowedOrigins === '*'
        ? '*'
        : (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ''))) {
              return callback(null, true);
            }
            const err = new Error(`Origin ${origin} not allowed by CORS`);
            err.statusCode = 403;
            return callback(err);
          },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-checkout-token']
  })
);
app.use(
  express.json({
    limit: '5mb',
    verify: (req, res, buf) => {
      if (req.originalUrl && req.originalUrl.includes('/razorpay/webhook')) {
        req.rawBody = buf;
      }
    }
  })
);
app.use(morgan('dev'));

// Serve local product & brand media fallback when present (if not fully migrated out of repo)
const localProductMediaDir = path.resolve(__dirname, '../../client/public/product_media');
const localAssetsDir = path.resolve(__dirname, '../../client/public/assets');
if (fs.existsSync(localProductMediaDir)) {
  app.use(
    '/product_media',
    express.static(localProductMediaDir, {
      maxAge: '1d',
      etag: true
    })
  );
}
if (fs.existsSync(localAssetsDir)) {
  app.use(
    '/assets',
    express.static(localAssetsDir, {
      maxAge: '1d',
      etag: true
    })
  );
}

// API Routes with targeted rate limits
app.use('/api/v1', apiRateLimiter);
app.use('/api/v1/auth/login', authRateLimiter);
app.use('/api/v1/auth/register', authRateLimiter);
app.use('/api/v1/auth/role-applications', authRateLimiter);
app.use('/api/v1/orders', orderRateLimiter);
app.use('/api/v1/config/visitor-phone', orderRateLimiter);

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/producer', producerRoutes);
app.use('/api/v1/dealer', dealerRoutes);
app.use('/api/v1/promoter', promoterRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/media', mediaRoutes);
app.use('/api/v1/delivery', deliveryRoutes);
app.use('/api/v1/config', configRoutes);
app.use('/api/v1/storage', storageRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    service: 'Good Bee Skincare Ecosystem API',
    database: isConnected() ? 'PostgreSQL (Connected & Synchronized)' : 'In-Memory Fallback (Dev Only)',
    persistent: isConnected(),
    storage: isS3Configured()
      ? `${getStorageProviderLabel()} (Configured)`
      : 'Local Fallback (Object Storage Not Configured)',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Root ping for cloud platform probes
app.get('/', (req, res) => {
  res.json({
    service: 'Good Bee Skincare Ecosystem API',
    status: 'ONLINE',
    health: '/api/health'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[Good Bee Server Error]', err);
  const status = err.statusCode || err.status || 500;
  res.status(status).json({
    error: status === 500 ? 'Internal Server Error' : err.message,
    ...(status !== 500 ? {} : { message: err.message })
  });
});

async function startServer() {
  try {
    validateProductionConfig();
    if (isProduction()) {
      await initPostgres();
      await seedNeonDatabase();
    }
  } catch (err) {
    console.error('[Startup Fatal Error]', err.message);
    process.exit(1);
  }

  // Bind HTTP listener after verifying mandatory production database & config
  app.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(`  GOOD BEE API Server running on port ${PORT}`);
    console.log(`  Health Check: http://localhost:${PORT}/api/health`);
    console.log(`===============================================`);
  });

  if (!isProduction()) {
    try {
      const connected = await initPostgres();
      if (connected) {
        await seedNeonDatabase();
      }
      console.log(`  Database Mode: ${isConnected() ? 'PostgreSQL (Persistent)' : 'In-Memory Dev Fallback'}`);
    } catch (err) {
      console.warn('[Database Init Catch]', err.message);
    }
  }
}

startServer();
