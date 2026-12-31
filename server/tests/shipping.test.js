import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';

import orderRoutes from '../src/routes/order.routes.js';
import configRoutes from '../src/routes/config.routes.js';
import adminRoutes from '../src/routes/admin.routes.js';
import { signToken } from '../src/middleware/auth.js';
import { store } from '../src/db/store.js';
import { setShippingFetchForTesting, clearShippingTokenCache } from '../src/services/shippingService.js';

const WEBHOOK_TOKEN = 'gb_shipping_webhook_test_token_12345';

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/orders', orderRoutes);
  app.use('/api/v1/config', configRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use((err, req, res, next) => {
    res.status(err.statusCode || 500).json({ error: err.message });
  });
  return app;
}

async function startServer() {
  const server = http.createServer(buildApp());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return body;
    }
  };
}

test('Behind-the-scenes shipping flow keeps vendor hidden on all public endpoints', async () => {
  process.env.SHIPROCKET_EMAIL = 'api@goodbee-test.example';
  process.env.SHIPROCKET_PASSWORD = 'test-password-123';
  process.env.SHIPROCKET_PICKUP_LOCATION = 'Primary';
  process.env.SHIPROCKET_PICKUP_PINCODE = '560001';
  process.env.SHIPROCKET_WEBHOOK_TOKEN = WEBHOOK_TOKEN;
  process.env.SHIPROCKET_AUTO_CREATE = 'false';

  clearShippingTokenCache();
  let authCalls = 0;
  let capturedCreateBody = null;

  setShippingFetchForTesting(async (url, opts = {}) => {
    const u = String(url);
    if (u.endsWith('/auth/login')) {
      authCalls++;
      return jsonResponse({ token: 'sr_jwt_cached_token' });
    }
    if (u.includes('/courier/serviceability/')) {
      return jsonResponse({
        data: {
          available_courier_companies: [
            { courier_name: 'Delhivery Air', estimated_delivery_days: '2', cod: 1, city: 'Mumbai', state: 'Maharashtra' }
          ]
        }
      });
    }
    if (u.endsWith('/orders/create/adhoc')) {
      capturedCreateBody = JSON.parse(opts.body);
      return jsonResponse({
        order_id: 991122,
        shipment_id: 778899,
        status: 'NEW'
      });
    }
    if (u.endsWith('/courier/assign/awb')) {
      return jsonResponse({
        response: {
          data: {
            awb_code: 'AWB1234567890',
            courier_name: 'Delhivery Air'
          }
        }
      });
    }
    if (u.endsWith('/courier/generate/pickup')) {
      return jsonResponse({ pickup_status: 1 });
    }
    if (u.endsWith('/courier/generate/label')) {
      return jsonResponse({ label_url: 'https://cdn.example.com/label-778899.pdf' });
    }
    if (u.includes('/courier/track/awb/')) {
      return jsonResponse({
        tracking_data: {
          shipment_status: 6,
          shipment_track: [
            {
              courier_name: 'Delhivery Air',
              current_status: 'Shipped via Shiprocket',
              edd: '2026-12-31'
            }
          ],
          shipment_track_activities: [
            {
              date: '2026-12-29 14:00',
              status: 'Shipped',
              activity: 'Picked up via Shiprocket hub https://shiprocket.co/track/123',
              location: 'Bengaluru'
            }
          ]
        }
      });
    }
    if (u.endsWith('/orders/cancel')) {
      return jsonResponse({ status: 200 });
    }
    return jsonResponse({ error: `Unexpected URL: ${u}` }, 404);
  });

  const testOrderId = 'GB-ORD-SHIP-TEST-1';
  store.orders.unshift({
    id: testOrderId,
    customerId: null,
    customerName: 'Asha Rao',
    customerEmail: 'asha@example.com',
    customerPhone: '+91 98765 43210',
    items: [{ productId: 'gb_prod_frankincense', title: 'Goodbee Frankincense Essential Oil', price: 320, quantity: 2 }],
    subtotal: 640,
    discount: 0,
    shipping: 99,
    total: 739,
    paymentMethod: 'RAZORPAY',
    paymentStatus: 'PAID',
    orderStatus: 'PROCESSING',
    status: 'PROCESSING',
    shippingAddress: {
      street: '12 MG Road',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001'
    },
    createdAt: new Date().toISOString()
  });

  const adminToken = signToken({ id: 'usr_admin', email: 'admin@goodbee.test', role: 'ADMIN', name: 'Admin' });
  const { server, baseUrl } = await startServer();

  try {
    // 1. Public config MUST NOT expose Shiprocket or shipping creds
    const pubCfg = await fetch(`${baseUrl}/api/v1/config/public`).then((r) => r.text());
    assert.equal(/shiprocket/i.test(pubCfg), false);

    // 2. Public pincode endpoint uses live serviceability transparently without vendor names
    const pinRes = await fetch(`${baseUrl}/api/v1/config/pincode/400001`);
    assert.equal(pinRes.status, 200);
    const pinBody = await pinRes.text();
    assert.equal(/shiprocket/i.test(pinBody), false);
    const pinData = JSON.parse(pinBody);
    assert.equal(pinData.serviceable, true);
    assert.equal(pinData.etaDaysMin, 2);

    // 3. Admin creates shipment + assigns AWB
    const createRes = await fetch(`${baseUrl}/api/v1/admin/orders/${testOrderId}/shipment/create`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignAwb: true })
    });
    assert.equal(createRes.status, 200);
    const created = await createRes.json();
    assert.equal(created.order.awbCode, 'AWB1234567890');
    assert.equal(created.order.courierName, 'Delhivery Air');
    assert.equal(capturedCreateBody.billing_phone, '9876543210');
    assert.equal(capturedCreateBody.payment_method, 'Prepaid');
    assert.equal(capturedCreateBody.sub_total, 640);
    assert.equal(authCalls, 1, 'JWT token should be cached across calls');

    // 4. Admin gets label URL
    const labelRes = await fetch(`${baseUrl}/api/v1/admin/orders/${testOrderId}/shipment/label`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(labelRes.status, 200);
    const labelData = await labelRes.json();
    assert.equal(labelData.labelUrl, 'https://cdn.example.com/label-778899.pdf');

    // 5. Admin syncs tracking — vendor text is scrubbed
    const syncRes = await fetch(`${baseUrl}/api/v1/admin/orders/${testOrderId}/shipment/sync`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(syncRes.status, 200);
    const syncData = await syncRes.json();
    assert.equal(syncData.order.orderStatus, 'SHIPPED');
    assert.equal(/shiprocket/i.test(JSON.stringify(syncData.order.trackingEvents)), false);

    // 6. Public tracking endpoint strips all internal provider fields & URLs
    const trackRes = await fetch(`${baseUrl}/api/v1/orders/track?q=${testOrderId}`);
    assert.equal(trackRes.status, 200);
    const trackText = await trackRes.text();
    assert.equal(/shiprocket/i.test(trackText), false);
    const trackJson = JSON.parse(trackText);
    assert.equal(trackJson.order.awbCode, 'AWB1234567890');
    assert.equal(trackJson.order.shippingProvider, undefined);
    assert.equal(trackJson.order.shippingOrderId, undefined);
    assert.equal(trackJson.order.shippingShipmentId, undefined);
    assert.equal(trackJson.order.shippingLabelUrl, undefined);

    // 7. Webhook rejects bad token, accepts valid token and updates order to DELIVERED
    const badWh = await fetch(`${baseUrl}/api/v1/orders/shipping-webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': 'wrong-token' },
      body: JSON.stringify({ awb: 'AWB1234567890', current_status: 'Delivered' })
    });
    assert.equal(badWh.status, 401);

    const okWh = await fetch(`${baseUrl}/api/v1/orders/shipping-webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': WEBHOOK_TOKEN },
      body: JSON.stringify({
        awb: 'AWB1234567890',
        current_status: 'Delivered',
        current_status_id: 7,
        etd: '2026-12-29'
      })
    });
    assert.equal(okWh.status, 200);
    const afterWh = await fetch(`${baseUrl}/api/v1/orders/track?q=${testOrderId}`).then((r) => r.json());
    assert.equal(afterWh.order.orderStatus, 'DELIVERED');
  } finally {
    setShippingFetchForTesting(null);
    store.orders = store.orders.filter((o) => o.id !== testOrderId);
    server.close();
  }
});
