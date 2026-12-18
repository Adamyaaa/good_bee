import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';

import orderRoutes from '../src/routes/order.routes.js';
import adminRoutes from '../src/routes/admin.routes.js';
import { signToken } from '../src/middleware/auth.js';
import { store } from '../src/db/store.js';
import {
  getJwtSecret,
  getCheckoutTokenSecret,
  getAllowedCorsOrigins,
  validateProductionConfig,
  isDemoSeedEnabled
} from '../src/config/env.js';
import { securityHeaders, createRateLimiter } from '../src/middleware/security.js';
import { initPostgres } from '../src/db/pg.js';

function buildApp() {
  const app = express();
  app.use(securityHeaders());
  app.use(express.json());
  app.use('/api/v1/orders', orderRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use((err, req, res, next) => {
    res.status(err.statusCode || 500).json({ error: err.message });
  });
  return app;
}

async function startServer(customApp = buildApp()) {
  const server = http.createServer(customApp);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return { server, baseUrl: `http://127.0.0.1:${addr.port}` };
}

test('P0 Security & Revenue Guardrails (GB-01 to GB-05)', async (t) => {
  const { server, baseUrl } = await startServer();
  let prod = null;
  let initialStock = null;

  t.after(async () => {
    if (prod && initialStock !== null) {
      prod.stock = initialStock;
    }
    await new Promise((resolve) => server.close(resolve));
  });

  const adminUser = store.users.find((u) => u.role === 'ADMIN');
  const customerUser = store.users.find((u) => u.role === 'CUSTOMER');
  assert.ok(adminUser && customerUser, 'Test store must provide dev admin and customer accounts');

  const adminToken = signToken(adminUser);
  const customerToken = signToken(customerUser);

  prod = store.products[0];
  initialStock = prod.stock;
  prod.stock = 10;

  await t.test('GB-01: Dynamic UPI QR enforces checkoutToken, submits to PENDING_VERIFICATION, and requires Admin to mark PAID', async () => {
    const stockBefore = prod.stock;

    const createRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ productId: prod.id, quantity: 2 }],
        customerName: 'QR Guest',
        customerEmail: 'qrguest@example.com',
        customerPhone: '+919900112233',
        paymentMethod: 'DYNAMIC_UPI_QR'
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    const orderId = created.order.id;
    const checkoutToken = created.checkoutToken;
    assert.ok(created.dynamicQr?.upiIntentString);
    assert.equal(prod.stock, stockBefore, 'Stock must not deduct before QR verification');

    // Unauthorized access without checkoutToken is rejected
    const unauthQrRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}/verify-qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ upiRef: '409821890123' })
    });
    assert.equal(unauthQrRes.status, 403);

    // Invalid/empty UTR is rejected
    const badUtrRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}/verify-qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ upiRef: '123', checkoutToken })
    });
    assert.equal(badUtrRes.status, 400);

    // Valid UTR moves order to PENDING_VERIFICATION without marking PAID or deducting stock
    const submitRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}/verify-qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ upiRef: '409821890123', checkoutToken })
    });
    assert.equal(submitRes.status, 202);
    const submitted = await submitRes.json();
    assert.equal(submitted.pendingVerification, true);
    assert.equal(submitted.verified, false);
    assert.equal(submitted.order.paymentStatus, 'PENDING_VERIFICATION');
    assert.equal(submitted.order.upiRef, '409821890123');
    assert.equal(prod.stock, stockBefore);

    // Customer cannot call admin confirm-qr
    const custConfirmRes = await fetch(`${baseUrl}/api/v1/admin/orders/${orderId}/confirm-qr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({})
    });
    assert.equal(custConfirmRes.status, 403);

    // Admin confirms UPI QR -> marks PAID & deducts stock strictly once
    const adminConfirmRes = await fetch(`${baseUrl}/api/v1/admin/orders/${orderId}/confirm-qr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({})
    });
    assert.equal(adminConfirmRes.status, 200);
    const confirmed = await adminConfirmRes.json();
    assert.equal(confirmed.order.paymentStatus, 'PAID');
    assert.equal(prod.stock, stockBefore - 2);

    // Re-confirming does not double-deduct stock
    const dupConfirmRes = await fetch(`${baseUrl}/api/v1/admin/orders/${orderId}/confirm-qr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({})
    });
    assert.equal(dupConfirmRes.status, 200);
    assert.equal(prod.stock, stockBefore - 2);
  });

  await t.test('GB-01b: Admin reject-qr marks pending UPI order FAILED without deducting stock', async () => {
    const stockBefore = prod.stock;
    const createRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ productId: prod.id, quantity: 1 }],
        customerName: 'Fake UTR Guest',
        customerEmail: 'fake@example.com',
        customerPhone: '+919900112234',
        paymentMethod: 'DYNAMIC_UPI_QR'
      })
    });
    const created = await createRes.json();

    await fetch(`${baseUrl}/api/v1/orders/${created.order.id}/verify-qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ upiRef: 'FAKEUTR99999', checkoutToken: created.checkoutToken })
    });

    const rejectRes = await fetch(`${baseUrl}/api/v1/admin/orders/${created.order.id}/reject-qr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({ reason: 'Not credited in bank' })
    });
    assert.equal(rejectRes.status, 200);
    const rejected = await rejectRes.json();
    assert.equal(rejected.order.paymentStatus, 'FAILED');
    assert.equal(prod.stock, stockBefore);
  });

  await t.test('GB-02: Overselling blocked (single & split lines) and COD orders deduct stock once', async () => {
    const stockBefore = prod.stock;

    // Exceeding stock on single item fails
    const overRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ productId: prod.id, quantity: stockBefore + 5 }],
        customerName: 'Over Buyer',
        customerEmail: 'over@example.com',
        customerPhone: '+919900112235',
        paymentMethod: 'COD'
      })
    });
    assert.equal(overRes.status, 400);
    const overData = await overRes.json();
    assert.equal(overData.code, 'INSUFFICIENT_STOCK');
    assert.equal(prod.stock, stockBefore);

    // Split duplicate lines summing over stock also blocked
    const splitOverRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          { productId: prod.id, quantity: Math.max(1, stockBefore - 1) },
          { productId: prod.id, quantity: 2 }
        ],
        customerName: 'Split Over Buyer',
        customerEmail: 'split@example.com',
        customerPhone: '+919900112236',
        paymentMethod: 'COD'
      })
    });
    assert.equal(splitOverRes.status, 400);
    assert.equal(prod.stock, stockBefore);

    // Valid COD order deducts stock immediately
    const codRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ productId: prod.id, quantity: 2 }],
        customerName: 'COD Buyer',
        customerEmail: 'cod@example.com',
        customerPhone: '+919900112237',
        paymentMethod: 'COD'
      })
    });
    assert.equal(codRes.status, 201);
    const codData = await codRes.json();
    assert.equal(codData.order.paymentMethod, 'COD');
    assert.equal(codData.order.paymentMeta?.stockDeducted, true);
    assert.equal(prod.stock, stockBefore - 2);
  });

  await t.test('GB-03 & GB-05: Secrets, production fail-fast checks, and demo gating', async () => {
    assert.notEqual(getJwtSecret(), 'goodbee_secret_luxury_token_key_2026');
    assert.notEqual(getCheckoutTokenSecret(), getJwtSecret());

    const prevEnv = {
      NODE_ENV: process.env.NODE_ENV,
      JWT_SECRET: process.env.JWT_SECRET,
      DATABASE_URL: process.env.DATABASE_URL,
      POSTGRES_URL: process.env.POSTGRES_URL,
      CORS_ORIGIN: process.env.CORS_ORIGIN,
      ALLOW_DEMO_SEED: process.env.ALLOW_DEMO_SEED
    };

    try {
      process.env.NODE_ENV = 'production';
      delete process.env.JWT_SECRET;
      delete process.env.DATABASE_URL;
      delete process.env.POSTGRES_URL;
      delete process.env.ALLOW_DEMO_SEED;
      process.env.CORS_ORIGIN = '*';

      assert.equal(isDemoSeedEnabled(), false);
      assert.throws(() => validateProductionConfig(), /JWT_SECRET/);

      process.env.JWT_SECRET = 'goodbee_secret_luxury_token_key_2026';
      assert.throws(() => validateProductionConfig(), /legacy development default/);

      process.env.JWT_SECRET = 'a'.repeat(40);
      assert.throws(() => validateProductionConfig(), /DATABASE_URL/);

      await assert.rejects(() => initPostgres(), /DATABASE_URL is missing in production/);

      const corsOrigins = getAllowedCorsOrigins();
      assert.ok(Array.isArray(corsOrigins) && !corsOrigins.includes('*'));
    } finally {
      Object.entries(prevEnv).forEach(([k, v]) => {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      });
    }
  });

  await t.test('GB-04: Security headers & rate limiter enforcement', async () => {
    const rlApp = express();
    rlApp.use(securityHeaders());
    rlApp.use(
      '/limited',
      createRateLimiter({
        windowMs: 60000,
        max: 2,
        keyPrefix: 'test',
        skip: (req) => req.path === '/bypass'
      })
    );
    rlApp.get('/limited/ping', (req, res) => res.json({ ok: true }));
    rlApp.get('/limited/bypass', (req, res) => res.json({ ok: true }));

    const rlSrv = await startServer(rlApp);
    try {
      const r1 = await fetch(`${rlSrv.baseUrl}/limited/ping`);
      assert.equal(r1.status, 200);
      assert.equal(r1.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(r1.headers.get('x-frame-options'), 'DENY');
      assert.equal(r1.headers.get('x-ratelimit-limit'), '2');

      const r2 = await fetch(`${rlSrv.baseUrl}/limited/ping`);
      assert.equal(r2.status, 200);

      const r3 = await fetch(`${rlSrv.baseUrl}/limited/ping`);
      assert.equal(r3.status, 429);
      assert.ok(r3.headers.get('retry-after'));

      const bypassed = await fetch(`${rlSrv.baseUrl}/limited/bypass`);
      assert.equal(bypassed.status, 200);
    } finally {
      await new Promise((resolve) => rlSrv.server.close(resolve));
    }
  });
});
